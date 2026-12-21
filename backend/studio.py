"""Mercado Estúdio: entitlements, saved edits, customer images, export gate, 'Meus vídeos'."""
import re
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from db import db
from payments import PLAN_COVERS, PROMPT_LIMIT, active_subscription
from roles import current_member
from seed_v2 import ASPECTS, PRICES, TYPE_NAMES
from storage import APP_NAME, MIME_TYPES, StorageError, get_object, put_object

router = APIRouter(prefix="/api/studio")
HEX = re.compile(r"^#[0-9A-Fa-f]{6}$")
IMG_EXT = {"jpg", "jpeg", "png", "webp"}


def now_iso():
    return datetime.now(timezone.utc).isoformat()


async def entitlement(member: dict, p: dict) -> dict:
    sub = await active_subscription(member["user_id"])
    plan = sub["lookup_key"] if sub else None
    owned = bool(await db.purchases.find_one({"user_id": member["user_id"], "product_id": p["id"]}))
    is_owner = member["role"] == "admin" or p.get("owner_id") == member["user_id"]
    covered = bool(plan and p["type"] in PLAN_COVERS.get(plan, set()))
    reason = "owner" if is_owner else "purchased" if owned else "plan" if covered else None
    return {"can_export": bool(reason), "reason": reason, "owned": owned, "plan": plan,
            "plan_covers": covered, "price_cents": PRICES.get(p["type"], 99), "type": p["type"],
            "type_name": TYPE_NAMES.get(p["type"]),
            "mensal_covers": p["type"] in PLAN_COVERS["mm_mensal"],
            "can_upgrade": plan == "mm_mensal",
            "auto_edit": bool(plan) or member["role"] == "admin",
            "prompt_limit": PROMPT_LIMIT.get(plan) if plan else 0}


async def _product(slug_or_id: str, member: dict) -> dict:
    p = await db.products.find_one({"$or": [{"slug": slug_or_id}, {"id": slug_or_id}], "type": {"$in": list(PRICES)}},
                                   {"_id": 0, "delivery": 0})
    if not p or (p["status"] != "approved" and p.get("owner_id") != member["user_id"] and member["role"] != "admin"):
        raise HTTPException(404, "Modelo não encontrado")
    return p


def _public(p: dict) -> dict:
    return {k: v for k, v in p.items() if k not in ("price_cents", "sales", "files", "review_note")}


@router.get("/videos")
async def my_videos(member=Depends(current_member)):
    purchases = await db.purchases.find({"user_id": member["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)
    projects = await db.projects.find({"user_id": member["user_id"]}, {"_id": 0}).sort("updated_at", -1).to_list(500)
    ids = list(dict.fromkeys([x["product_id"] for x in purchases] + [x["product_id"] for x in projects]))
    prods = {p["id"]: p async for p in db.products.find({"id": {"$in": ids}, "type": {"$in": list(PRICES)}}, {"_id": 0})}
    proj = {x["product_id"]: x for x in projects}
    bought = {x["product_id"]: x for x in purchases}
    sub = await active_subscription(member["user_id"])
    plan = sub["lookup_key"] if sub else None
    items = []
    for pid in ids:
        p = prods.get(pid)
        if not p:
            continue
        covered = bool(plan and p["type"] in PLAN_COVERS.get(plan, set()))
        owned = pid in bought
        items.append({"product": _public(p), "owned": owned, "plan_covers": covered,
                      "can_export": owned or covered or member["role"] == "admin",
                      "purchased_at": bought.get(pid, {}).get("created_at"),
                      "edits": proj.get(pid, {}).get("edits"), "updated_at": proj.get(pid, {}).get("updated_at"),
                      "exports": proj.get(pid, {}).get("exports", 0)})
    return {"items": items, "plan": plan}


@router.get("/media/{file_id}")
async def studio_media(file_id: str, member=Depends(current_member)):
    f = await db.files.find_one({"id": file_id, "owner_id": member["user_id"], "kind": "studio_image",
                                 "is_deleted": False}, {"_id": 0})
    if not f:
        raise HTTPException(404, "Imagem não encontrada")
    try:
        data, ct = await run_in_threadpool(get_object, f["storage_path"])
    except StorageError as e:
        raise HTTPException(e.status if e.status in (402, 403, 404, 503) else 502, e.message)
    return Response(content=data, media_type=f.get("content_type", ct), headers={"Cache-Control": "private, max-age=3600"})


@router.post("/uploads")
async def studio_upload(file: UploadFile = File(...), member=Depends(current_member)):
    data = await file.read()
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(413, "Imagem muito grande (máx. 8 MB)")
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in (file.filename or "") else ""
    if ext not in IMG_EXT:
        raise HTTPException(400, "Use uma imagem JPG, PNG ou WEBP")
    ct = MIME_TYPES.get(ext, "image/jpeg")
    path = f"{APP_NAME}/studio/{member['user_id']}/{uuid.uuid4()}.{ext}"
    try:
        res = await run_in_threadpool(put_object, path, data, ct)
    except StorageError as e:
        raise HTTPException(e.status if e.status in (402, 403, 503) else 502, e.message)
    rec = {"id": str(uuid.uuid4()), "owner_id": member["user_id"], "storage_path": res["path"], "kind": "studio_image",
           "original_filename": file.filename, "content_type": ct, "size": res.get("size", len(data)),
           "public": False, "is_deleted": False, "created_at": now_iso()}
    await db.files.insert_one(rec.copy())
    return {"id": rec["id"], "size": rec["size"]}


class SceneEdit(BaseModel):
    title: str = Field("", max_length=90)
    text: str = Field("", max_length=120)


class Edits(BaseModel):
    scenes: List[SceneEdit] = Field(default_factory=list, max_length=6)
    palette: dict = Field(default_factory=dict)
    aspect: str = "9:16"
    image_id: Optional[str] = None
    chart_values: List[float] = Field(default_factory=list, max_length=8)
    prompt_id: Optional[str] = None


@router.get("/{slug}")
async def studio_get(slug: str, member=Depends(current_member)):
    p = await _product(slug, member)
    proj = await db.projects.find_one({"user_id": member["user_id"], "product_id": p["id"]}, {"_id": 0})
    return {"product": _public(p), "access": await entitlement(member, p), "edits": (proj or {}).get("edits")}


@router.put("/{product_id}/project")
async def studio_save(product_id: str, body: Edits, member=Depends(current_member)):
    p = await _product(product_id, member)
    pal = {k: v for k, v in body.palette.items() if k in ("bg", "surface", "accent", "accent2", "text") and HEX.match(str(v))}
    if body.image_id and not await db.files.find_one({"id": body.image_id, "owner_id": member["user_id"],
                                                      "kind": "studio_image", "is_deleted": False}):
        raise HTTPException(400, "Imagem inválida")
    edits = {"scenes": [s.model_dump() for s in body.scenes], "palette": pal,
             "aspect": body.aspect if body.aspect in ASPECTS else "9:16", "image_id": body.image_id,
             "chart_values": body.chart_values, "prompt_id": body.prompt_id}
    await db.projects.update_one({"user_id": member["user_id"], "product_id": p["id"]},
                                 {"$set": {"edits": edits, "updated_at": now_iso(), "slug": p["slug"]},
                                  "$setOnInsert": {"id": str(uuid.uuid4()), "user_id": member["user_id"],
                                                   "product_id": p["id"], "created_at": now_iso(), "exports": 0}},
                                 upsert=True)
    return {"ok": True, "edits": edits}


@router.post("/{product_id}/export")
async def studio_export(product_id: str, member=Depends(current_member)):
    """Server-side gate before the browser renders the clean (no watermark) MP4."""
    p = await _product(product_id, member)
    acc = await entitlement(member, p)
    if not acc["can_export"]:
        raise HTTPException(402, "Libere este vídeo para baixar sem marca d'água")
    await db.products.update_one({"id": p["id"]}, {"$inc": {"downloads": 1}})
    await db.projects.update_one({"user_id": member["user_id"], "product_id": p["id"]},
                                 {"$inc": {"exports": 1}, "$set": {"last_export_at": now_iso(), "slug": p["slug"]},
                                  "$setOnInsert": {"id": str(uuid.uuid4()), "user_id": member["user_id"],
                                                   "product_id": p["id"], "created_at": now_iso()}}, upsert=True)
    await db.downloads.insert_one({"user_id": member["user_id"], "product_id": p["id"], "title": p["title"],
                                   "reason": acc["reason"], "created_at": now_iso()})
    return {"ok": True, "reason": acc["reason"]}
