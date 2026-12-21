import asyncio
import logging
import os
import re
import unicodedata
import uuid
from contextlib import suppress
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, FastAPI, File, Form, HTTPException, Query, Response, UploadFile
from pymongo import ASCENDING, DESCENDING, IndexModel
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool
from starlette.middleware.cors import CORSMiddleware

from db import client, db
from clerk_auth import clerk_router
from roles import (ROLES, RANK, IN_ENV, current_member, effective_role, move_retired_roles, require_role)
import payments
from payments import HOUSE_ID, active_subscription
import ai
from storage import APP_NAME, MIME_TYPES, StorageError, get_object, put_object
from kits import build_zip, plugin_files, template_kit_files
import seed_data as S

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

INDEXES = {
    "users": [IndexModel([("user_id", ASCENDING)], name="user_id", unique=True)],
    "products": [IndexModel([("id", ASCENDING)], name="id", unique=True),
                 IndexModel([("slug", ASCENDING)], name="slug", unique=True),
                 IndexModel([("status", ASCENDING), ("type", ASCENDING), ("category", ASCENDING)], name="status_type_cat"),
                 IndexModel([("owner_id", ASCENDING)], name="owner")],
    "purchases": [IndexModel([("user_id", ASCENDING), ("product_id", ASCENDING)], name="user_product", unique=True)],
    "payment_transactions": [IndexModel([("session_id", ASCENDING)], name="session", unique=True),
                             IndexModel([("user_id", ASCENDING), ("created_at", DESCENDING)], name="user_created"),
                             IndexModel([("stripe_subscription_id", ASCENDING)], name="sub")],
    "files": [IndexModel([("id", ASCENDING)], name="id", unique=True)],
    "earnings": [IndexModel([("creator_id", ASCENDING), ("status", ASCENDING)], name="creator_status")],
    "scripts": [IndexModel([("user_id", ASCENDING), ("created_at", DESCENDING)], name="user_created")],
    "creator_applications": [IndexModel([("user_id", ASCENDING)], name="user_id", unique=True)],
    "downloads": [IndexModel([("user_id", ASCENDING), ("created_at", DESCENDING)], name="user_created")],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


app = FastAPI(title="mercadomotion.ai")
api = APIRouter(prefix="/api")


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def slugify(text: str) -> str:
    t = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")[:60] or "item"


# ---------------- Seed ----------------
def _tpl_doc(t):
    slug, title, sub, cat, mockup, variant, pal, aspects, dur, price, featured, scenes, tags = t
    return {"slug": slug, "type": "template", "title": title, "subtitle": sub,
            "description": f"{sub}. Template narrativo editável no estilo SaaS motion, com cenas de Gancho, Problema, "
                           f"Solução, Benefícios e CTA, mockups prontos para receber suas referências (prints, logos, "
                           f"vídeos) e texto imersivo animado palavra por palavra.",
            "category": cat, "tags": tags, "price_cents": price, "aspects": aspects, "duration": dur,
            "software": ["After Effects", "Premiere Pro"], "resolution": "4K",
            "includes": ["Storyboard com 5 cenas narrativas", "Roteiro editável", "Prévia HTML animada", "Paleta e fontes",
                         "Placeholders de mockup REPLACE_*", "Guia de edição"],
            "featured": featured, "included_in_subscription": True, "kit": "template",
            "preview": {"variant": variant, "mockup": mockup, "palette": S.PAL[pal], "scenes": scenes}}


async def seed_catalog():
    if await db.products.count_documents({"owner_id": HOUSE_ID}) > 0:
        return
    docs, by_slug = [], {}
    base = {"owner_id": HOUSE_ID, "owner_name": "mercadomotion.ai", "status": "approved", "sales": 0, "downloads": 0,
            "files": [], "cover_id": None, "preview_video_id": None, "pack_item_ids": [], "delivery": None}
    for i, t in enumerate(S.T):
        d = {**base, **_tpl_doc(t), "id": str(uuid.uuid4()), "rating": round(4.6 + (i % 4) * 0.1, 1),
             "created_at": now_iso()}
        by_slug[d["slug"]] = d
        docs.append(d)
    for slug, title, sub, cat, price, items, pal, mockup in S.PACKS:
        first = by_slug[items[0]]
        docs.append({**base, "id": str(uuid.uuid4()), "slug": slug, "type": "pack", "title": title, "subtitle": sub,
                     "description": f"{sub}. Compre uma vez e baixe todos os templates do pack, com licença comercial.",
                     "category": cat, "tags": ["pack"], "price_cents": price, "aspects": ["16:9", "9:16", "1:1"],
                     "duration": f"{len(items)} templates", "software": ["After Effects", "Premiere Pro"],
                     "resolution": "4K", "includes": [by_slug[s]["title"] for s in items], "featured": True,
                     "included_in_subscription": True, "kit": "pack", "rating": 4.9, "created_at": now_iso(),
                     "pack_item_ids": [by_slug[s]["id"] for s in items],
                     "preview": {"variant": "bold", "mockup": mockup, "palette": S.PAL[pal],
                                 "scenes": first["preview"]["scenes"]}})
    for slug, title, sub, price, kit, includes in S.PLUGINS:
        docs.append({**base, "id": str(uuid.uuid4()), "slug": slug, "type": "plugin", "title": title, "subtitle": sub,
                     "description": f"{sub}. Ferramenta para acelerar a edição dos templates de motion.",
                     "category": "Plugins & Scripts", "tags": ["script", "after effects"], "price_cents": price,
                     "aspects": [], "duration": "", "software": ["After Effects"], "resolution": "",
                     "includes": includes, "featured": False, "included_in_subscription": True, "kit": kit,
                     "rating": 4.8, "created_at": now_iso(),
                     "preview": {"variant": "minimal", "mockup": "code", "palette": S.PAL["aqua"],
                                 "scenes": S.sc((title, "Script para After Effects"), ("Horas de trabalho manual", "Repetitivo."),
                                                ("1 clique. Pronto.", "Automatize."), ("Rápido • Leve • Seguro", "AE 2020+"),
                                                ("Baixe agora", "mercadomotion.ai"))}})
    for slug, title, sub, price, includes in S.TOOLS:
        docs.append({**base, "id": str(uuid.uuid4()), "slug": slug, "type": "tool", "title": title, "subtitle": sub,
                     "description": f"{sub}. Ferramenta externa: após o pagamento, as instruções de acesso aparecem na sua Biblioteca.",
                     "category": "Ferramentas Premium", "tags": ["acesso", "licença"], "price_cents": price,
                     "aspects": [], "duration": "", "software": [], "resolution": "", "includes": includes,
                     "featured": False, "included_in_subscription": False, "kit": "tool", "rating": 4.7,
                     "created_at": now_iso(),
                     "delivery": "Pagamento confirmado! A equipe mercadomotion.ai enviará suas credenciais de acesso para o seu e-mail em até 24h úteis.",
                     "preview": {"variant": "saas", "mockup": "browser", "palette": S.PAL["ocean"],
                                 "scenes": S.sc((title, "Acesso premium"), ("Ferramentas caras e espalhadas", ""),
                                                ("Tudo em um só acesso", ""), ("Licença comercial", ""), ("Libere agora", ""))}})
    await db.products.insert_many(docs)
    logger.info("Seeded %d products", len(docs))


async def upgrade_house_previews():
    """One-time (preview_v<2) distinct preview art for house plugins/tools; never overwrites admin edits after."""
    from seed_previews import PREVIEWS_V2, preview_for
    for slug in PREVIEWS_V2:
        pv = preview_for(slug)
        await db.products.update_one({"slug": slug, "owner_id": HOUSE_ID, "preview_v": {"$ne": 2}},
                                     {"$set": {"preview": pv, "preview_v": 2}})


# ---------------- Helpers ----------------
PUBLIC_EXCLUDE = {"_id": 0, "delivery": 0, "review_note": 0}


def public_product(p: dict) -> dict:
    p = {k: v for k, v in p.items() if k not in ("_id", "delivery")}
    p["files"] = [{"id": f.get("id"), "name": f.get("name"), "size": f.get("size")} for f in p.get("files", [])]
    return p


async def can_download(member: dict, product: dict) -> tuple:
    if member["role"] == "admin" or product.get("owner_id") == member["user_id"]:
        return True, "owner"
    if await db.purchases.find_one({"user_id": member["user_id"], "product_id": product["id"]}):
        return True, "purchased"
    # bought a pack that contains this item
    packs = await db.products.find({"type": "pack", "pack_item_ids": product["id"]}, {"id": 1, "_id": 0}).to_list(50)
    if packs and await db.purchases.find_one({"user_id": member["user_id"], "product_id": {"$in": [x["id"] for x in packs]}}):
        return True, "pack"
    if product.get("included_in_subscription") and await active_subscription(member["user_id"]):
        return True, "subscription"
    return False, None


# ---------------- Public catalog ----------------
TYPES = ["template", "pack", "plugin", "tool"]


@api.get("/")
async def root():
    return {"app": "mercadomotion.ai", "ok": True}


@api.get("/catalog/meta")
async def catalog_meta():
    pipeline = [{"$match": {"status": "approved"}}, {"$group": {"_id": {"c": "$category", "t": "$type"}, "n": {"$sum": 1}}}]
    cats, types = {}, {t: 0 for t in TYPES}
    async for r in db.products.aggregate(pipeline):
        cats[r["_id"]["c"]] = cats.get(r["_id"]["c"], 0) + r["n"]
        types[r["_id"]["t"]] = types.get(r["_id"]["t"], 0) + r["n"]
    creators = await db.users.count_documents({"role": "creator", **IN_ENV})
    total_sales = 0
    async for r in db.products.aggregate([{"$group": {"_id": None, "s": {"$sum": "$sales"}, "d": {"$sum": "$downloads"}}}]):
        total_sales = r["s"] + r["d"]
    return {"categories": [{"name": k, "count": v} for k, v in sorted(cats.items(), key=lambda x: -x[1])],
            "types": types, "creators": creators, "total_items": sum(types.values()), "activity": total_sales}


@api.get("/products")
async def list_products(type: Optional[str] = None, category: Optional[str] = None, q: Optional[str] = None,
                        aspect: Optional[str] = None, sort: str = "featured", featured: bool = False,
                        page: int = Query(1, ge=1), limit: int = Query(24, ge=1, le=60)):
    flt = {"status": "approved"}
    if type:
        types = [t for t in type.split(",") if t in TYPES]
        flt["type"] = {"$in": types}
    if category:
        flt["category"] = category
    if aspect:
        flt["aspects"] = aspect
    if featured:
        flt["featured"] = True
    if q:
        rx = {"$regex": re.escape(q.strip()[:60]), "$options": "i"}
        flt["$or"] = [{"title": rx}, {"subtitle": rx}, {"tags": rx}, {"category": rx}]
    sorts = {"featured": [("featured", -1), ("sales", -1), ("created_at", -1)], "new": [("created_at", -1)],
             "price_asc": [("price_cents", 1)], "price_desc": [("price_cents", -1)], "popular": [("sales", -1), ("downloads", -1)]}
    total = await db.products.count_documents(flt)
    items = await db.products.find(flt, PUBLIC_EXCLUDE).sort(sorts.get(sort, sorts["featured"])) \
        .skip((page - 1) * limit).limit(limit).to_list(limit)
    return {"items": [public_product(p) for p in items], "total": total, "page": page,
            "pages": max(1, -(-total // limit))}


@api.get("/products/{slug}")
async def get_product(slug: str):
    p = await db.products.find_one({"slug": slug, "status": "approved"}, PUBLIC_EXCLUDE)
    if not p:
        raise HTTPException(404, "Item não encontrado")
    pack_items = []
    if p.get("pack_item_ids"):
        pack_items = await db.products.find({"id": {"$in": p["pack_item_ids"]}, "status": "approved"}, PUBLIC_EXCLUDE).to_list(60)
    related = await db.products.find({"status": "approved", "type": p["type"], "id": {"$ne": p["id"]},
                                      "$or": [{"category": p["category"]}, {"featured": True}]}, PUBLIC_EXCLUDE) \
        .sort("sales", -1).limit(4).to_list(4)
    in_packs = await db.products.find({"type": "pack", "status": "approved", "pack_item_ids": p["id"]},
                                      {"_id": 0, "id": 1, "slug": 1, "title": 1, "price_cents": 1}).to_list(10)
    return {**public_product(p), "pack_items": [public_product(x) for x in pack_items],
            "related": [public_product(x) for x in related], "in_packs": in_packs}


@api.get("/media/{file_id}")
async def public_media(file_id: str):
    f = await db.files.find_one({"id": file_id, "public": True, "is_deleted": False}, {"_id": 0})
    if not f:
        raise HTTPException(404, "Mídia não encontrada")
    try:
        data, ct = await run_in_threadpool(get_object, f["storage_path"])
    except StorageError as e:
        raise HTTPException(e.status if e.status in (402, 403, 404, 503) else 502, e.message)
    return Response(content=data, media_type=f.get("content_type", ct), headers={"Cache-Control": "public, max-age=86400"})


# ---------------- Me / library ----------------
@api.get("/me")
async def me(member=Depends(current_member)):
    sub = await active_subscription(member["user_id"])
    app_ = await db.creator_applications.find_one({"user_id": member["user_id"]}, {"_id": 0})
    return {"user_id": member["user_id"], "email": member.get("email"), "name": member.get("name"),
            "role": member["role"], "subscription": {"active": bool(sub), "plan": sub["lookup_key"] if sub else None,
                                                    "since": sub["created_at"].isoformat() if sub and hasattr(sub["created_at"], "isoformat") else None},
            "creator_application": app_}


@api.get("/products/{product_id}/access")
async def product_access(product_id: str, member=Depends(current_member)):
    p = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not p or (p["status"] != "approved" and p.get("owner_id") != member["user_id"] and member["role"] != "admin"):
        raise HTTPException(404, "Item não encontrado")
    ok, reason = await can_download(member, p)
    owned = bool(await db.purchases.find_one({"user_id": member["user_id"], "product_id": product_id}))
    return {"can_download": ok and p["type"] != "tool", "reason": reason, "owned": owned,
            "delivery": p.get("delivery") if (p["type"] == "tool" and (owned or member["role"] == "admin")) else None}


@api.get("/products/{product_id}/download")
async def download(product_id: str, member=Depends(current_member)):
    p = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Item não encontrado")
    ok, _ = await can_download(member, p)
    if not ok or (p["status"] != "approved" and p.get("owner_id") != member["user_id"] and member["role"] != "admin"):
        raise HTTPException(404, "Item não encontrado")
    if p["type"] == "tool":
        raise HTTPException(400, "Ferramentas externas são entregues pela Biblioteca")
    files = []
    if p["type"] == "pack":
        items = await db.products.find({"id": {"$in": p.get("pack_item_ids", [])}}, {"_id": 0}).to_list(60)
        for it in items:
            files += [(f"{it['slug']}/{n}", d) for n, d in template_kit_files(it)]
    elif p["type"] == "plugin" and p.get("kit") in ("text_animator", "mockup_replacer", "render_booster", "expressions"):
        files += plugin_files(p)
    else:
        files += [(f"kit/{n}", d) for n, d in template_kit_files(p)]
    for f in p.get("files", []):
        rec = await db.files.find_one({"id": f["id"], "is_deleted": False}, {"_id": 0})
        if rec:
            try:
                data, _ct = await run_in_threadpool(get_object, rec["storage_path"])
                files.append((f"projeto/{rec['original_filename']}", data))
            except StorageError as e:
                raise HTTPException(e.status if e.status in (402, 403, 404, 503) else 502, e.message)
    blob = await run_in_threadpool(build_zip, files)
    await db.products.update_one({"id": product_id}, {"$inc": {"downloads": 1}})
    await db.downloads.insert_one({"user_id": member["user_id"], "product_id": product_id, "title": p["title"],
                                   "created_at": now_iso()})
    return Response(content=blob, media_type="application/zip",
                    headers={"Content-Disposition": f'attachment; filename="{p["slug"]}-mercadomotion.zip"'})


@api.get("/library")
async def library(member=Depends(current_member)):
    purchases = await db.purchases.find({"user_id": member["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)
    ids = [x["product_id"] for x in purchases]
    prods = {p["id"]: p async for p in db.products.find({"id": {"$in": ids}}, {"_id": 0})}
    items = []
    for x in purchases:
        p = prods.get(x["product_id"])
        if not p:
            continue
        items.append({**public_product(p), "purchased_at": x["created_at"],
                      "delivery": p.get("delivery") if p["type"] == "tool" else None})
    sub = await active_subscription(member["user_id"])
    orders = await db.payment_transactions.find({"user_id": member["user_id"], "payment_status": {"$ne": "pending"}},
                                                {"_id": 0, "session_id": 1, "kind": 1, "lookup_key": 1, "items": 1,
                                                 "amount_cents": 1, "payment_status": 1, "subscription_status": 1,
                                                 "created_at": 1}).sort("created_at", -1).to_list(100)
    downloads = await db.downloads.find({"user_id": member["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(30)
    return {"items": items, "orders": orders, "downloads": downloads,
            "subscription": {"active": bool(sub), "plan": sub["lookup_key"] if sub else None,
                             "status": sub.get("subscription_status") if sub else None}}


# ---------------- Uploads ----------------
MAX_BYTES = 50 * 1024 * 1024
KIND_EXT = {"project": {"zip", "rar", "7z", "aep", "aet", "prproj", "mogrt", "jsx", "jsxbin", "zxp", "ffx", "pdf", "txt", "json"},
            "preview": {"mp4", "webm", "mov"}, "cover": {"jpg", "jpeg", "png", "webp", "gif"}}


@api.post("/uploads")
async def upload(file: UploadFile = File(...), kind: str = Form(...), member=Depends(require_role("admin", "creator"))):
    if kind not in KIND_EXT:
        raise HTTPException(400, "Tipo de upload inválido")
    data = await file.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Arquivo muito grande (máx. 50 MB)")
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in (file.filename or "") else ""
    if ext not in KIND_EXT[kind]:
        raise HTTPException(400, f"Formato não aceito para {kind}: use {', '.join(sorted(KIND_EXT[kind]))}")
    ct = MIME_TYPES.get(ext, "application/octet-stream")
    path = f"{APP_NAME}/uploads/{member['user_id']}/{kind}/{uuid.uuid4()}.{ext}"
    try:
        res = await run_in_threadpool(put_object, path, data, ct)
    except StorageError as e:
        raise HTTPException(e.status if e.status in (402, 403, 503) else 502, e.message)
    rec = {"id": str(uuid.uuid4()), "owner_id": member["user_id"], "storage_path": res["path"], "kind": kind,
           "original_filename": file.filename, "content_type": ct, "size": res.get("size", len(data)),
           "public": kind in ("preview", "cover"), "is_deleted": False, "created_at": now_iso()}
    await db.files.insert_one(rec.copy())
    return {k: v for k, v in rec.items() if k != "storage_path"}


# ---------------- Product write (creator / admin) ----------------
HEX = re.compile(r"^#[0-9A-Fa-f]{6}$")
VARIANTS = {"saas", "bold", "minimal", "ecom"}
MOCKUPS = {"dashboard", "phone", "browser", "social", "product", "type", "logo", "code"}


class Scene(BaseModel):
    label: str = Field("", max_length=30)
    title: str = Field(..., max_length=80)
    text: str = Field("", max_length=120)
    kind: str = "hook"


class Palette(BaseModel):
    bg: str = "#0B0B10"
    surface: str = "#151524"
    accent: str = "#D7FF2F"
    accent2: str = "#2EE9C6"
    text: str = "#F5F6FA"


class Preview(BaseModel):
    variant: str = "saas"
    mockup: str = "dashboard"
    palette: Palette = Palette()
    scenes: List[Scene] = Field(default_factory=list, max_length=6)


class ProductIn(BaseModel):
    type: str = "template"
    title: str = Field(..., min_length=3, max_length=80)
    subtitle: str = Field("", max_length=160)
    description: str = Field("", max_length=3000)
    category: str = Field(..., min_length=2, max_length=40)
    tags: List[str] = Field(default_factory=list, max_length=10)
    price_cents: int = Field(..., ge=500, le=500000)
    aspects: List[str] = Field(default_factory=list)
    software: List[str] = Field(default_factory=list, max_length=5)
    duration: str = Field("", max_length=30)
    resolution: str = Field("", max_length=20)
    includes: List[str] = Field(default_factory=list, max_length=15)
    preview: Preview = Preview()
    file_ids: List[str] = Field(default_factory=list, max_length=10)
    preview_video_id: Optional[str] = None
    cover_id: Optional[str] = None
    pack_item_ids: List[str] = Field(default_factory=list, max_length=60)
    # admin-only fields (ignored for creators)
    featured: bool = False
    included_in_subscription: bool = True
    delivery: Optional[str] = Field(None, max_length=2000)


KINDS = ["hook", "problem", "solution", "features", "cta"]


async def _clean(body: ProductIn, member: dict) -> dict:
    is_admin = member["role"] == "admin"
    if body.type not in (TYPES if is_admin else ["template", "pack", "plugin"]):
        raise HTTPException(403, "Tipo de item não permitido")
    pv = body.preview.model_dump()
    if pv["variant"] not in VARIANTS:
        pv["variant"] = "saas"
    if pv["mockup"] not in MOCKUPS:
        pv["mockup"] = "dashboard"
    for k, v in pv["palette"].items():
        if not HEX.match(v or ""):
            raise HTTPException(400, f"Cor inválida em {k}")
    for i, s in enumerate(pv["scenes"]):
        s["kind"] = KINDS[min(i, 4)]
        s["label"] = s["label"] or ["Gancho", "Problema", "Solução", "Benefícios", "CTA", "Extra"][i]
    # files must belong to the caller (or admin)
    scope = {} if is_admin else {"owner_id": member["user_id"]}
    files = []
    for fid in body.file_ids:
        f = await db.files.find_one({"id": fid, "kind": "project", "is_deleted": False, **scope}, {"_id": 0})
        if not f:
            raise HTTPException(400, "Arquivo de projeto inválido")
        files.append({"id": f["id"], "name": f["original_filename"], "size": f["size"]})
    for fid, kind in ((body.preview_video_id, "preview"), (body.cover_id, "cover")):
        if fid and not await db.files.find_one({"id": fid, "kind": kind, "is_deleted": False, **scope}):
            raise HTTPException(400, "Mídia de prévia inválida")
    pack_ids = []
    if body.type == "pack" and body.pack_item_ids:
        q = {"id": {"$in": body.pack_item_ids}, "type": "template"}
        if not is_admin:
            q["owner_id"] = member["user_id"]
        pack_ids = [x["id"] async for x in db.products.find(q, {"id": 1})]
    doc = {"type": body.type, "title": body.title.strip(), "subtitle": body.subtitle.strip(),
           "description": body.description.strip(), "category": body.category.strip(),
           "tags": [t.strip()[:30] for t in body.tags if t.strip()], "price_cents": body.price_cents,
           "aspects": [a for a in body.aspects if a in ("16:9", "9:16", "1:1", "4:5")],
           "software": [s[:30] for s in body.software], "duration": body.duration, "resolution": body.resolution,
           "includes": [i[:100] for i in body.includes if i.strip()], "preview": pv, "files": files,
           "preview_video_id": body.preview_video_id, "cover_id": body.cover_id, "pack_item_ids": pack_ids,
           "updated_at": now_iso()}
    if is_admin:
        doc.update({"featured": body.featured, "included_in_subscription": body.included_in_subscription,
                    "delivery": body.delivery})
    return doc


async def _unique_slug(title: str) -> str:
    base = slugify(title)
    slug, n = base, 2
    while await db.products.find_one({"slug": slug}):
        slug = f"{base}-{n}"
        n += 1
    return slug


@api.get("/creator/products")
async def creator_products(member=Depends(require_role("admin", "creator"))):
    return await db.products.find({"owner_id": member["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)


@api.post("/creator/products")
async def creator_create(body: ProductIn, member=Depends(require_role("admin", "creator"))):
    doc = await _clean(body, member)
    is_admin = member["role"] == "admin"
    doc.update({"id": str(uuid.uuid4()), "slug": await _unique_slug(body.title),
                "owner_id": member["user_id"], "owner_name": member.get("name") or "Criador",
                "status": "approved" if is_admin else "pending", "sales": 0, "downloads": 0, "rating": 5.0,
                "kit": "template" if body.type == "template" else body.type, "created_at": now_iso(),
                "featured": doc.get("featured", False),
                "included_in_subscription": doc.get("included_in_subscription", body.type != "tool")})
    await db.products.insert_one(doc.copy())
    return doc


@api.put("/creator/products/{product_id}")
async def creator_update(product_id: str, body: ProductIn, member=Depends(require_role("admin", "creator"))):
    p = await db.products.find_one({"id": product_id, "owner_id": member["user_id"]}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Item não encontrado")
    doc = await _clean(body, member)
    if member["role"] != "admin":
        doc["status"] = "pending"  # every creator edit goes back to review
        doc["review_note"] = None
    await db.products.update_one({"id": product_id}, {"$set": doc})
    return await db.products.find_one({"id": product_id}, {"_id": 0})


@api.get("/creator/earnings")
async def creator_earnings(member=Depends(require_role("admin", "creator"))):
    rows = await db.earnings.find({"creator_id": member["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)
    pending = sum(r["amount_cents"] for r in rows if r["status"] == "pending")
    paid = sum(r["amount_cents"] for r in rows if r["status"] == "paid")
    return {"rows": rows, "pending_cents": pending, "paid_cents": paid, "sales": len(rows), "share": payments.CREATOR_SHARE}


class ApplicationIn(BaseModel):
    bio: str = Field(..., min_length=10, max_length=1000)
    portfolio: str = Field("", max_length=300)
    pix_key: str = Field("", max_length=120)


@api.post("/creator/apply")
async def creator_apply(body: ApplicationIn, member=Depends(current_member)):
    if member["role"] in ("creator", "admin"):
        raise HTTPException(409, "Você já é criador")
    await db.creator_applications.update_one(
        {"user_id": member["user_id"]},
        {"$set": {"bio": body.bio, "portfolio": body.portfolio, "pix_key": body.pix_key, "status": "pending",
                  "name": member.get("name"), "email": member.get("email"), "updated_at": now_iso()},
         "$setOnInsert": {"id": str(uuid.uuid4()), "user_id": member["user_id"], "created_at": now_iso()}},
        upsert=True)
    return await db.creator_applications.find_one({"user_id": member["user_id"]}, {"_id": 0})


# ---------------- Admin ----------------
admin_dep = require_role("admin")


@api.get("/admin/stats")
async def admin_stats(_=Depends(admin_dep)):
    paid = {"payment_status": "paid"}
    revenue = 0
    async for r in db.payment_transactions.aggregate([{"$match": paid}, {"$group": {"_id": None, "s": {"$sum": "$amount_cents"}}}]):
        revenue = r["s"]
    subs = await db.payment_transactions.count_documents({**paid, "lookup_key": {"$in": payments.PLAN_KEYS},
                                                          "subscription_status": {"$in": ["active", "trialing"]}})
    pending_payout = 0
    async for r in db.earnings.aggregate([{"$match": {"status": "pending"}}, {"$group": {"_id": None, "s": {"$sum": "$amount_cents"}}}]):
        pending_payout = r["s"]
    return {"revenue_cents": revenue, "orders": await db.payment_transactions.count_documents(paid),
            "active_subscriptions": subs,
            "pending_review": await db.products.count_documents({"status": "pending"}),
            "pending_applications": await db.creator_applications.count_documents({"status": "pending"}),
            "products": await db.products.count_documents({"status": "approved"}),
            "users": await db.users.count_documents(IN_ENV), "pending_payout_cents": pending_payout}


@api.get("/admin/products")
async def admin_products(status: Optional[str] = None, _=Depends(admin_dep)):
    flt = {"status": status} if status in ("pending", "approved", "rejected", "archived") else {}
    return await db.products.find(flt, {"_id": 0}).sort("created_at", -1).to_list(500)


@api.put("/admin/products/{product_id}")
async def admin_update(product_id: str, body: ProductIn, member=Depends(admin_dep)):
    p = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Item não encontrado")
    doc = await _clean(body, member)
    if p.get("owner_id") != HOUSE_ID and p.get("owner_id") != member["user_id"]:
        # keep creator's own uploads when admin edits a creator item
        doc["files"] = doc["files"] or p.get("files", [])
    await db.products.update_one({"id": product_id}, {"$set": doc})
    return await db.products.find_one({"id": product_id}, {"_id": 0})


class ReviewIn(BaseModel):
    action: str
    note: str = Field("", max_length=500)


@api.post("/admin/products/{product_id}/review")
async def admin_review(product_id: str, body: ReviewIn, _=Depends(admin_dep)):
    status = {"approve": "approved", "reject": "rejected", "archive": "archived"}.get(body.action)
    if not status:
        raise HTTPException(400, "Ação inválida")
    res = await db.products.update_one({"id": product_id}, {"$set": {"status": status, "review_note": body.note or None,
                                                                    "reviewed_at": now_iso()}})
    if not res.matched_count:
        raise HTTPException(404, "Item não encontrado")
    return {"id": product_id, "status": status}


@api.get("/admin/sales")
async def admin_sales(_=Depends(admin_dep)):
    return await db.payment_transactions.find({}, {"_id": 0}).sort("created_at", -1).to_list(300)


@api.get("/admin/applications")
async def admin_applications(_=Depends(admin_dep)):
    return await db.creator_applications.find({}, {"_id": 0}).sort("created_at", -1).to_list(300)


@api.post("/admin/applications/{user_id}")
async def admin_application_decide(user_id: str, body: ReviewIn, _=Depends(admin_dep)):
    if body.action not in ("approve", "reject"):
        raise HTTPException(400, "Ação inválida")
    a = await db.creator_applications.find_one({"user_id": user_id})
    if not a:
        raise HTTPException(404, "Solicitação não encontrada")
    await db.creator_applications.update_one({"user_id": user_id}, {"$set": {
        "status": "approved" if body.action == "approve" else "rejected", "note": body.note, "decided_at": now_iso()}})
    if body.action == "approve":
        u = await db.users.find_one({"user_id": user_id, **IN_ENV})
        if u and effective_role(u.get("role")) == "member":
            await db.users.update_one({"user_id": user_id}, {"$set": {"role": "creator"}})
    return {"ok": True}


@api.get("/admin/payouts")
async def admin_payouts(_=Depends(admin_dep)):
    rows = []
    async for r in db.earnings.aggregate([{"$match": {"status": "pending"}},
                                          {"$group": {"_id": "$creator_id", "amount": {"$sum": "$amount_cents"}, "n": {"$sum": 1}}}]):
        u = await db.users.find_one({"user_id": r["_id"]}, {"_id": 0, "name": 1, "email": 1})
        a = await db.creator_applications.find_one({"user_id": r["_id"]}, {"_id": 0, "pix_key": 1})
        rows.append({"creator_id": r["_id"], "amount_cents": r["amount"], "sales": r["n"],
                     "name": (u or {}).get("name"), "email": (u or {}).get("email"), "pix_key": (a or {}).get("pix_key")})
    return rows


@api.post("/admin/payouts/{creator_id}/mark-paid")
async def admin_mark_paid(creator_id: str, _=Depends(admin_dep)):
    res = await db.earnings.update_many({"creator_id": creator_id, "status": "pending"},
                                        {"$set": {"status": "paid", "paid_at": now_iso()}})
    return {"updated": res.modified_count}


@api.get("/users")
async def list_users(admin: dict = Depends(admin_dep)):
    people = await db.users.find(IN_ENV, {"_id": 0}).to_list(1000)
    return {"roles": [r for r in ROLES if RANK[r] <= RANK[admin["role"]]],
            "users": [{**p, "role": effective_role(p.get("role"))} for p in people]}


class RoleIn(BaseModel):
    role: str


@api.patch("/users/{user_id}/role")
async def set_role(user_id: str, body: RoleIn, admin: dict = Depends(admin_dep)):
    if body.role not in ROLES or RANK[body.role] > RANK[admin["role"]]:
        raise HTTPException(status_code=403, detail="Not allowed")
    target = await db.users.find_one({"user_id": user_id, **IN_ENV}, {"_id": 0})
    if target is None:
        raise HTTPException(status_code=404, detail="Not found")
    if (effective_role(target.get("role")) == "admin" and body.role != "admin"
            and await db.users.count_documents({"role": "admin", **IN_ENV}) <= 1):
        raise HTTPException(status_code=409, detail="Mantenha pelo menos um admin")
    await db.users.update_one({"user_id": user_id}, {"$set": {"role": body.role}})
    return {"user_id": user_id, "role": body.role}


app.include_router(api)
app.include_router(payments.router)
app.include_router(ai.router)
app.include_router(clerk_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    app.state.index_task = asyncio.create_task(ensure_indexes())
    await move_retired_roles()
    try:
        await seed_catalog()
        await upgrade_house_previews()
    except Exception as e:
        logger.error("seed failed: %s", e)
    await payments.sync_catalog_on_startup()


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
