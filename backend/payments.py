import json
import logging
import os
import uuid
from contextlib import suppress
from datetime import datetime, timezone
from urllib.parse import urlparse

import stripe
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool

from db import db
from roles import current_member

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api")
TAX_MODE = "full"  # digital goods; falls back to calc_only where managed payments is unavailable
PAID = ("paid", "no_payment_required")
OPEN = ["pending", "failed", "expired"]
CREATOR_SHARE = 0.70
HOUSE_ID = "mercadomotion"

CATALOG = [
    {"emergent_product_id": "mm_plano_mensal", "name": "mercadomotion.ai Plano Mensal", "tax_code": "txcd_10000000",
     "prices": [{"lookup_key": "mm_mensal", "amount": 1990, "currency": "brl", "interval": "month"}]},
    {"emergent_product_id": "mm_plano_premium", "name": "mercadomotion.ai Plano Premium", "tax_code": "txcd_10000000",
     "prices": [{"lookup_key": "mm_premium", "amount": 2990, "currency": "brl", "interval": "month"}]},
]
CATALOG_IDS = {e["emergent_product_id"] for e in CATALOG}
LEGACY_IDS = {"mm_unlimited"}
PLAN_KEYS = [p["lookup_key"] for e in CATALOG for p in e["prices"]]
PLAN_COVERS = {"mm_mensal": {"template", "text", "data"}, "mm_premium": {"template", "text", "data", "mockup"}}
PROMPT_LIMIT = {"mm_mensal": 20, "mm_premium": None}
PLANS_PUBLIC = [
    {"lookup_key": "mm_mensal", "name": "Plano Mensal", "amount": 1990, "interval": "month",
     "features": ["Todos os templates narrativos", "Todos os motions de texto", "Todos os números e gráficos",
                  "Mercado Estúdio completo", "Mercado Prompt: 20 gerações por mês", "Mockups por R$ 1,99 cada"]},
    {"lookup_key": "mm_premium", "name": "Plano Premium", "amount": 2990, "interval": "month", "badge": "Mais completo",
     "features": ["Tudo do Plano Mensal", "Todos os mockups liberados", "Mercado Prompt ilimitado",
                  "Edição automática ilimitada", "Downloads ilimitados em 1080p"]},
]


def stripe_ready() -> None:
    key = os.environ.get("STRIPE_SECRET_KEY")
    if not key:
        raise HTTPException(503, "Pagamentos ainda não configurados")
    stripe.api_key = key


def now():
    return datetime.now(timezone.utc)


def sync_catalog() -> None:
    products = {p.to_dict().get("metadata", {}).get("emergent_product_id"): p
                for p in stripe.Product.list(active=True).auto_paging_iter()}
    for entry in CATALOG:
        product = products.get(entry["emergent_product_id"]) or stripe.Product.create(
            name=entry["name"], tax_code=entry["tax_code"],
            metadata={"managed_by": "emergent", "emergent_product_id": entry["emergent_product_id"]})
        for p in entry["prices"]:
            found = stripe.Price.list(lookup_keys=[p["lookup_key"]], active=True, limit=1).data
            if found and found[0].product != product.id:
                owner = stripe.Product.retrieve(found[0].product)
                if owner.metadata.get("emergent_product_id") not in LEGACY_IDS:
                    logger.error("lookup_key %s held by another product", p["lookup_key"])
                    continue
                stripe.Price.modify(found[0].id, active=False)  # retire legacy plan price; key moves below
                found = []
            if found and (found[0].unit_amount != p["amount"] or found[0].currency != p["currency"]):
                stripe.Price.modify(found[0].id, active=False)
                found = []
            if not found:
                kw = dict(product=product.id, unit_amount=p["amount"], currency=p["currency"],
                          lookup_key=p["lookup_key"], transfer_lookup_key=True)
                if p.get("interval"):
                    kw["recurring"] = {"interval": p["interval"]}
                stripe.Price.create(**kw)


async def sync_catalog_on_startup():
    if os.environ.get("STRIPE_MODE") == "live" or not os.environ.get("STRIPE_SECRET_KEY"):
        return
    stripe_ready()
    try:
        await run_in_threadpool(sync_catalog)
    except stripe.StripeError as e:
        logger.error("Stripe catalog sync failed: %s", e)


def create_session(kwargs: dict):
    if TAX_MODE == "full":
        try:
            return stripe.checkout.Session.create(**kwargs, managed_payments={"enabled": True})
        except stripe.InvalidRequestError as e:
            msg = str(e).lower()
            if "managed payments" not in msg and "ineligible" not in msg:
                raise
    if TAX_MODE != "diy":
        try:
            if stripe.tax.Settings.retrieve().status == "active":
                return stripe.checkout.Session.create(**kwargs, automatic_tax={"enabled": True},
                                                      billing_address_collection="required")
        except stripe.StripeError as e:
            logger.warning("Stripe Tax check failed: %s", e)
        logger.warning("Stripe Tax is not set up (head office address in Stripe Tax settings); no tax charged")
    return stripe.checkout.Session.create(**kwargs)


def _check_origin(origin_url: str, request: Request):
    host = urlparse(origin_url).hostname
    allowed = {request.url.hostname, (request.headers.get("x-forwarded-host") or "").split(",")[0].strip().split(":")[0]}
    if host not in allowed:
        raise HTTPException(400, "Invalid origin_url")


async def active_subscription(user_id: str):
    return await db.payment_transactions.find_one(
        {"user_id": user_id, "lookup_key": {"$in": PLAN_KEYS}, "payment_status": "paid",
         "subscription_status": {"$in": ["active", "trialing"]}},
        {"_id": 0}, sort=[("created_at", -1)])


async def plan_of(user_id: str):
    sub = await active_subscription(user_id)
    return sub["lookup_key"] if sub else None


@router.get("/payments/plans")
async def plans():
    return {"plans": PLANS_PUBLIC, "currency": "brl"}


class CheckoutRequest(BaseModel):
    lookup_key: str
    origin_url: str
    next: str = "/estudio"


def _safe_next(n: str) -> str:
    return n if isinstance(n, str) and n.startswith("/") and not n.startswith("//") and len(n) < 200 else "/estudio"


@router.post("/payments/checkout")
async def checkout(req: CheckoutRequest, request: Request, member=Depends(current_member)):
    _check_origin(req.origin_url, request)
    if req.lookup_key not in PLAN_KEYS:
        raise HTTPException(400, "Plano desconhecido")
    if await active_subscription(member["user_id"]):
        raise HTTPException(409, "Você já tem uma assinatura ativa")
    stripe_ready()
    prices = (await run_in_threadpool(stripe.Price.list, lookup_keys=[req.lookup_key], active=True, limit=1,
                                      expand=["data.product"])).data
    if not prices or prices[0].product.metadata.get("emergent_product_id") not in CATALOG_IDS:
        raise HTTPException(400, "Plano indisponível")
    price = prices[0]
    session = await run_in_threadpool(create_session, dict(
        line_items=[{"price": price.id, "quantity": 1}],
        mode="subscription",
        customer_email=member.get("email") or None,
        success_url=f"{req.origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}&next={_safe_next(req.next)}",
        cancel_url=f"{req.origin_url}/payment/cancel",
        metadata={"user_id": member["user_id"], "lookup_key": req.lookup_key, "kind": "subscription"}))
    await db.payment_transactions.insert_one({
        "session_id": session.id, "user_id": member["user_id"], "user_email": member.get("email"),
        "kind": "subscription", "lookup_key": req.lookup_key,
        "amount_cents": price.unit_amount or 0, "currency": price.currency, "items": [],
        "status": "initiated", "payment_status": "pending", "created_at": now(), "updated_at": now()})
    return {"checkout_url": session.url, "session_id": session.id}


TAX_CODES = {"template": "txcd_10302000", "text": "txcd_10302000", "data": "txcd_10302000", "mockup": "txcd_10302000"}


class ItemCheckoutRequest(BaseModel):
    product_id: str
    origin_url: str


@router.post("/payments/checkout-item")
async def checkout_item(req: ItemCheckoutRequest, request: Request, member=Depends(current_member)):
    from seed_v2 import PRICES
    _check_origin(req.origin_url, request)
    p = await db.products.find_one({"id": req.product_id, "status": "approved", "type": {"$in": list(PRICES)}}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Modelo não encontrado")
    if await db.purchases.find_one({"user_id": member["user_id"], "product_id": p["id"]}):
        raise HTTPException(409, "Você já tem este vídeo liberado")
    price = PRICES[p["type"]]  # fixed table, never from the client
    stripe_ready()
    session = await run_in_threadpool(create_session, dict(
        line_items=[{"price_data": {"currency": "brl", "unit_amount": price,
                                    "product_data": {"name": f"Vídeo 15s — {p['title']}"[:120],
                                                     "tax_code": TAX_CODES.get(p["type"], "txcd_10000000"),
                                                     "metadata": {"mm_product_id": p["id"]}}},
                     "quantity": 1}],
        mode="payment", customer_email=member.get("email") or None,
        success_url=f"{req.origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}&next=/estudio/{p['slug']}",
        cancel_url=f"{req.origin_url}/estudio/{p['slug']}",
        metadata={"user_id": member["user_id"], "kind": "item"}))
    items = [{"product_id": p["id"], "title": p["title"], "type": p["type"], "price_cents": price,
              "owner_id": p.get("owner_id", HOUSE_ID)}]
    await db.payment_transactions.insert_one({
        "session_id": session.id, "user_id": member["user_id"], "user_email": member.get("email"),
        "kind": "item", "lookup_key": None, "items": items, "amount_cents": price, "currency": "brl",
        "status": "initiated", "payment_status": "pending", "created_at": now(), "updated_at": now()})
    return {"checkout_url": session.url, "session_id": session.id}


class UpgradeRequest(BaseModel):
    origin_url: str


@router.post("/payments/upgrade")
async def upgrade_plan(req: UpgradeRequest, request: Request, member=Depends(current_member)):
    """Mensal -> Premium on the same Stripe subscription; Stripe charges only the prorated difference."""
    _check_origin(req.origin_url, request)
    sub = await active_subscription(member["user_id"])
    if not sub:
        raise HTTPException(404, "Você não tem um plano ativo")
    if sub["lookup_key"] == "mm_premium":
        raise HTTPException(409, "Você já está no Plano Premium")
    if not sub.get("stripe_subscription_id"):
        raise HTTPException(400, "Assinatura sem referência no Stripe")
    stripe_ready()
    try:
        prices = (await run_in_threadpool(stripe.Price.list, lookup_keys=["mm_premium"], active=True, limit=1)).data
        if not prices:
            raise HTTPException(503, "Plano Premium indisponível")
        s = await run_in_threadpool(stripe.Subscription.retrieve, sub["stripe_subscription_id"])
        item_id = s["items"]["data"][0]["id"]
        updated = await run_in_threadpool(
            stripe.Subscription.modify, sub["stripe_subscription_id"],
            items=[{"id": item_id, "price": prices[0].id}], proration_behavior="always_invoice",
            payment_behavior="error_if_incomplete", expand=["latest_invoice"])
    except stripe.StripeError as e:
        logger.error("upgrade failed: %s", e)
        raise HTTPException(402, "Não foi possível cobrar a diferença no cartão da assinatura. Tente novamente.")
    inv = updated.get("latest_invoice") or {}
    charged = int((inv.get("amount_paid") if isinstance(inv, dict) else 0) or 0)
    await db.payment_transactions.update_one({"session_id": sub["session_id"]},
                                             {"$set": {"lookup_key": "mm_premium", "upgraded_at": now(), "updated_at": now()}})
    await db.payment_transactions.insert_one({
        "session_id": f"upgrade_{uuid.uuid4()}", "user_id": member["user_id"], "user_email": member.get("email"),
        "kind": "upgrade", "lookup_key": "mm_premium_upgrade", "items": [], "amount_cents": charged, "currency": "brl",
        "status": "completed", "payment_status": "paid", "subscription_status": None,
        "stripe_subscription_id": None, "created_at": now(), "updated_at": now()})
    return {"ok": True, "plan": "mm_premium", "charged_cents": charged}


async def fulfil(tx: dict) -> None:
    """Runs exactly once per paid transaction."""
    if tx.get("kind") not in ("cart", "item"):
        return
    for item in tx.get("items", []):
        try:
            await db.purchases.update_one(
                {"user_id": tx["user_id"], "product_id": item["product_id"]},
                {"$setOnInsert": {"user_id": tx["user_id"], "product_id": item["product_id"],
                                  "title": item["title"], "type": item["type"], "price_cents": item["price_cents"],
                                  "session_id": tx["session_id"], "created_at": now().isoformat()}},
                upsert=True)
        except Exception as e:  # duplicate purchase race; keep going
            logger.warning("purchase upsert: %s", e)
        await db.products.update_one({"id": item["product_id"]}, {"$inc": {"sales": 1}})
        owner = item.get("owner_id") or HOUSE_ID
        if owner != HOUSE_ID:
            await db.earnings.insert_one({
                "creator_id": owner, "product_id": item["product_id"], "title": item["title"],
                "gross_cents": item["price_cents"], "amount_cents": int(round(item["price_cents"] * CREATOR_SHARE)),
                "session_id": tx["session_id"], "status": "pending", "created_at": now().isoformat()})


async def mark_paid(s: dict) -> None:
    res = await db.payment_transactions.update_one(
        {"session_id": s["id"], "payment_status": {"$in": OPEN}},
        {"$set": {"status": "completed", "payment_status": "paid", "stripe_customer_id": s.get("customer"),
                  "stripe_subscription_id": s.get("subscription"),
                  "subscription_status": "active" if s.get("subscription") else None,
                  "stripe_payment_intent_id": s.get("payment_intent"), "updated_at": now()}})
    if res.modified_count:
        tx = await db.payment_transactions.find_one({"session_id": s["id"]}, {"_id": 0})
        await fulfil(tx)


@router.get("/payments/status/{session_id}")
async def payment_status(session_id: str):
    record = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not record:
        raise HTTPException(404, "Pagamento não encontrado")
    if record["payment_status"] in OPEN:
        stripe_ready()
        try:
            s = await run_in_threadpool(stripe.checkout.Session.retrieve, session_id)
            if s.payment_status in PAID:
                await mark_paid(s.to_dict())
                record = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
        except stripe.StripeError:
            pass
    return {k: record.get(k) for k in ("session_id", "status", "payment_status", "kind")}


class PortalRequest(BaseModel):
    origin_url: str


@router.post("/payments/portal")
async def billing_portal(req: PortalRequest, request: Request, member=Depends(current_member)):
    _check_origin(req.origin_url, request)
    sub = await db.payment_transactions.find_one(
        {"user_id": member["user_id"], "lookup_key": {"$in": PLAN_KEYS}, "payment_status": "paid",
         "stripe_customer_id": {"$ne": None}}, {"_id": 0}, sort=[("created_at", -1)])
    if not sub:
        raise HTTPException(404, "Nenhuma assinatura encontrada")
    stripe_ready()
    try:
        portal = await run_in_threadpool(stripe.billing_portal.Session.create, customer=sub["stripe_customer_id"],
                                         return_url=f"{req.origin_url}/estudio")
    except stripe.StripeError as e:
        logger.error("billing portal: %s", e)
        raise HTTPException(502, "Não foi possível abrir o portal de assinatura agora")
    return {"url": portal.url}


@router.post("/stripe/webhook")
async def stripe_webhook(request: Request):
    stripe_ready()
    payload, secret = await request.body(), os.environ.get("STRIPE_WEBHOOK_SECRET")
    try:
        if secret:
            event = stripe.Webhook.construct_event(payload, request.headers.get("stripe-signature", ""), secret)
        else:
            event = await run_in_threadpool(stripe.Event.retrieve, json.loads(payload)["id"])
    except (ValueError, KeyError, TypeError, stripe.SignatureVerificationError, stripe.InvalidRequestError):
        raise HTTPException(400, "Invalid event")
    event = event.to_dict()
    obj, t = event["data"]["object"], event["type"]
    if t in ("checkout.session.completed", "checkout.session.async_payment_succeeded"):
        if obj.get("payment_status") in PAID:
            await mark_paid(obj)
    elif t in ("checkout.session.async_payment_failed", "checkout.session.expired"):
        state = "failed" if t.endswith("failed") else "expired"
        await db.payment_transactions.update_one(
            {"session_id": obj["id"], "payment_status": {"$ne": "paid"}},
            {"$set": {"status": state, "payment_status": state, "updated_at": now()}})
    elif t in ("customer.subscription.updated", "customer.subscription.deleted"):
        upd = {"subscription_status": obj["status"], "updated_at": now()}
        with suppress(Exception):
            lk = obj["items"]["data"][0]["price"].get("lookup_key")
            if lk in PLAN_KEYS:
                upd["lookup_key"] = lk
        await db.payment_transactions.update_many({"stripe_subscription_id": obj["id"]}, {"$set": upd})
    elif t == "charge.refunded":
        state = "refunded" if obj.get("refunded") else "partially_refunded"
        await db.payment_transactions.update_one(
            {"stripe_payment_intent_id": obj.get("payment_intent")},
            {"$set": {"status": state, "payment_status": state, "updated_at": now()}})
    return {"received": True}
