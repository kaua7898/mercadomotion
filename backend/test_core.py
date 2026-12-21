"""POC: Stripe checkout (subscription + dynamic price), object storage roundtrip, LLM streaming."""
import asyncio
import os
import uuid
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / ".env")

import requests
import stripe


def test_stripe():
    stripe.api_key = os.environ["STRIPE_SECRET_KEY"]
    s = stripe.checkout.Session.create(
        mode="payment",
        line_items=[{"price_data": {"currency": "brl", "unit_amount": 4900,
                                    "product_data": {"name": "POC Template", "tax_code": "txcd_10302000"}},
                     "quantity": 1}],
        success_url="https://example.com/s?session_id={CHECKOUT_SESSION_ID}",
        cancel_url="https://example.com/c")
    assert s.url.startswith("https://"), s
    print("STRIPE one-time OK", s.id[:20])
    s2 = stripe.checkout.Session.create(
        mode="subscription",
        line_items=[{"price_data": {"currency": "brl", "unit_amount": 7900, "recurring": {"interval": "month"},
                                    "product_data": {"name": "POC Plan"}}, "quantity": 1}],
        success_url="https://example.com/s?session_id={CHECKOUT_SESSION_ID}",
        cancel_url="https://example.com/c")
    assert s2.url
    print("STRIPE subscription OK")
    try:
        s3 = stripe.checkout.Session.create(
            mode="payment", managed_payments={"enabled": True},
            line_items=[{"price_data": {"currency": "brl", "unit_amount": 4900,
                                        "product_data": {"name": "POC", "tax_code": "txcd_10302000"}}, "quantity": 1}],
            success_url="https://example.com/s", cancel_url="https://example.com/c")
        print("STRIPE managed_payments OK")
    except Exception as e:
        print("STRIPE managed_payments not available:", str(e)[:160])


def test_storage():
    base = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
    url = base.rstrip("/") + "/objstore/api/v1/storage"
    key = os.environ["EMERGENT_STORAGE_KEY"]
    path = f"mercadomotion/poc/{uuid.uuid4()}.txt"
    r = requests.put(f"{url}/objects/{path}", headers={"X-Storage-Key": key, "Content-Type": "text/plain"},
                     data=b"hello motion", timeout=60)
    r.raise_for_status()
    p = r.json()["path"]
    g = requests.get(f"{url}/objects/{p}", headers={"X-Storage-Key": key}, timeout=60)
    g.raise_for_status()
    assert g.content == b"hello motion"
    print("STORAGE OK")


async def test_llm():
    from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone
    chat = LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=str(uuid.uuid4()),
                   system_message="Você é roteirista de motion.").with_model("anthropic", "claude-sonnet-5-5")
    n, text = 0, ""
    async for ev in chat.stream_message(UserMessage(text="Escreva 2 linhas de roteiro para um SaaS.")):
        if isinstance(ev, TextDelta):
            n += 1
            text += ev.content
        elif isinstance(ev, StreamDone):
            break
    assert n > 0 and text
    print("LLM OK", n, "deltas:", text[:80].replace("\n", " "))


if __name__ == "__main__":
    for name, fn in [("stripe", test_stripe), ("storage", test_storage)]:
        try:
            fn()
        except Exception as e:
            print(name.upper(), "FAIL", e)
    try:
        asyncio.run(test_llm())
    except Exception as e:
        print("LLM FAIL", e)
