import json
import logging
import os
from datetime import datetime, timezone
from typing import List
from urllib.parse import urlparse

import stripe
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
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
    {"emergent_product_id": "mm_unlimited", "name": "mercadomotion.ai Ilimitado", "tax_code": "txcd_10000000",
     "prices": [
         {"lookup_key": "mm_mensal", "amount": 5990, "currency": "brl", "interval": "month"},
         {"lookup_key": "mm_anual", "amount": 47900, "currency": "brl", "interval": "year"},
     ]},
]
CATALOG_IDS = {e["emergent_product_id"] for e in CATALOG}
PLAN_KEYS = [p["lookup_key"] for e in CATALOG for p in e["prices"]]
PLANS_PUBLIC = [
    {"lookup_key": "mm_mensal", "name": "Ilimitado Mensal", "amount": 5990, "interval": "month",
     "per_month": 5990, "badge": None},
    {"lookup_key": "mm_anual", "name": "Ilimitado Anual", "amount": 47900, "interval": "year",
     "per_month": 3992, "badge": "Economize 33%"},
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
                logger.error("lookup_key %s held by another product", p["lookup_key"])
                continue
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


@router.get("/payments/plans")
async def plans():
    return {"plans": PLANS_PUBLIC, "currency": "brl"}


class CheckoutRequest(BaseModel):
    lookup_key: str
    origin_url: str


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
        success_url=f"{req.origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
        cancel_url=f"{req.origin_url}/payment/cancel",
        metadata={"user_id": member["user_id"], "lookup_key": req.lookup_key, "kind": "subscription"}))
    await db.payment_transactions.insert_one({
        "session_id": session.id, "user_id": member["user_id"], "user_email": member.get("email"),
        "kind": "subscription", "lookup_key": req.lookup_key,
        "amount_cents": price.unit_amount or 0, "currency": price.currency, "items": [],
        "status": "initiated", "payment_status": "pending", "created_at": now(), "updated_at": now()})
    return {"checkout_url": session.url, "session_id": session.id}


class CartCheckoutRequest(BaseModel):
    product_ids: List[str] = Field(..., min_length=1, max_length=30)
    origin_url: str


TAX_CODES = {"template": "txcd_10302000", "pack": "txcd_10302000", "plugin": "txcd_10202000", "tool": "txcd_10103001"}


@router.post("/payments/checkout-cart")
async def checkout_cart(req: CartCheckoutRequest, request: Request, member=Depends(current_member)):
    _check_origin(req.origin_url, request)
    ids = list(dict.fromkeys(req.product_ids))
    products = await db.products.find({"id": {"$in": ids}, "status": "approved"}, {"_id": 0}).to_list(50)
    if len(products) != len(ids):
        raise HTTPException(400, "Algum item do carrinho não está mais disponível")
    owned = {p["product_id"] async for p in db.purchases.find({"user_id": member["user_id"], "product_id": {"$in": ids}})}
    products = [p for p in products if p["id"] not in owned and p.get("price_cents", 0) > 0]
    if not products:
        raise HTTPException(400, "Você já possui todos os itens do carrinho")
    stripe_ready()
    line_items = [{"price_data": {"currency": "brl", "unit_amount": int(p["price_cents"]),
                                  "product_data": {"name": p["title"][:120],
                                                   "tax_code": TAX_CODES.get(p["type"], "txcd_10000000"),
                                                   "metadata": {"mm_product_id": p["id"]}}},
                   "quantity": 1} for p in products]
    session = await run_in_threadpool(create_session, dict(
        line_items=line_items, mode="payment",
        customer_email=member.get("email") or None,
        success_url=f"{req.origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
        cancel_url=f"{req.origin_url}/payment/cancel",
        metadata={"user_id": member["user_id"], "kind": "cart"}))
    items = [{"product_id": p["id"], "title": p["title"], "type": p["type"], "price_cents": int(p["price_cents"]),
              "owner_id": p.get("owner_id", HOUSE_ID)} for p in products]
    await db.payment_transactions.insert_one({
        "session_id": session.id, "user_id": member["user_id"], "user_email": member.get("email"),
        "kind": "cart", "lookup_key": None, "items": items,
        "amount_cents": sum(i["price_cents"] for i in items), "currency": "brl",
        "status": "initiated", "payment_status": "pending", "created_at": now(), "updated_at": now()})
    return {"checkout_url": session.url, "session_id": session.id}


async def fulfil(tx: dict) -> None:
    """Runs exactly once per paid transaction."""
    if tx.get("kind") != "cart":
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
                                         return_url=f"{req.origin_url}/biblioteca")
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
        await db.payment_transactions.update_many(
            {"stripe_subscription_id": obj["id"]}, {"$set": {"subscription_status": obj["status"], "updated_at": now()}})
    elif t == "charge.refunded":
        state = "refunded" if obj.get("refunded") else "partially_refunded"
        await db.payment_transactions.update_one(
            {"stripe_payment_intent_id": obj.get("payment_intent")},
            {"$set": {"status": state, "payment_status": state, "updated_at": now()}})
    return {"received": True}
