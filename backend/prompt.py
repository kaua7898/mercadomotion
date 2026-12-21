"""Mercado Prompt: AI turns a briefing into a Studio-ready prompt; auto-edit fills a template's scenes. Subscribers only."""
import json
import logging
import os
import re
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from emergentintegrations.llm.chat import LlmChat, UserMessage

from ai import MODELS
from db import db
from payments import PROMPT_LIMIT, active_subscription
from roles import current_member
from seed_v2 import PRICES, TYPE_NAMES

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/prompt")
HEX = re.compile(r"^#[0-9A-Fa-f]{6}$")
LABELS = ["Gancho", "Problema", "Solução", "Benefícios", "CTA", "Extra"]


def now():
    return datetime.now(timezone.utc)


async def quota(member: dict) -> dict:
    sub = await active_subscription(member["user_id"])
    plan = sub["lookup_key"] if sub else None
    if member["role"] == "admin":
        return {"plan": plan or "admin", "allowed": True, "limit": None, "used": 0, "remaining": None}
    if not plan:
        return {"plan": None, "allowed": False, "limit": 0, "used": 0, "remaining": 0}
    limit = PROMPT_LIMIT.get(plan)
    month_start = now().replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    used = await db.prompt_usage.count_documents({"user_id": member["user_id"], "created_at": {"$gte": month_start}})
    remaining = None if limit is None else max(0, limit - used)
    return {"plan": plan, "allowed": remaining is None or remaining > 0, "limit": limit, "used": used, "remaining": remaining}


async def _spend(member: dict, kind: str) -> None:
    q = await quota(member)
    if q["plan"] is None:
        raise HTTPException(403, "O Mercado Prompt é exclusivo para assinantes.")
    if not q["allowed"]:
        raise HTTPException(402, "Você usou as 20 gerações do mês. Faça upgrade para o Premium e gere sem limites.")


async def _record(member: dict, kind: str) -> None:
    await db.prompt_usage.insert_one({"id": str(uuid.uuid4()), "user_id": member["user_id"], "kind": kind,
                                      "created_at": now().isoformat()})


def _json(text: str) -> dict:
    m = re.search(r"\{.*\}", text or "", re.S)
    if not m:
        raise ValueError("no json")
    return json.loads(m.group(0))


async def _llm(model_id: str, system: str, prompt: str) -> dict:
    if model_id not in MODELS:
        raise HTTPException(400, "Modelo inválido")
    provider, model, _ = MODELS[model_id]
    chat = LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=str(uuid.uuid4()),
                   system_message=system).with_model(provider, model)
    last = None
    for _ in range(2):
        try:
            return _json(await chat.send_message(UserMessage(text=prompt)))
        except (ValueError, json.JSONDecodeError) as e:
            last = e
            prompt = "Responda APENAS com o JSON válido pedido, sem texto extra.\n\n" + prompt
        except Exception as e:
            logger.error("LLM failed: %s", e)
            msg = "Saldo da chave de IA esgotado." if "budget" in str(e).lower() else "A IA não respondeu. Tente novamente."
            raise HTTPException(502, msg)
    logger.error("LLM json parse failed: %s", last)
    raise HTTPException(502, "A IA respondeu em formato inválido. Tente novamente.")


def _scenes(raw, n: int) -> list:
    out = []
    for i in range(n):
        s = (raw[i] if isinstance(raw, list) and i < len(raw) and isinstance(raw[i], dict) else {}) or {}
        out.append({"label": LABELS[min(i, 5)], "title": str(s.get("title", "")).strip()[:90],
                    "text": str(s.get("text", "")).strip()[:120]})
    return out


def _palette(raw) -> dict:
    raw = raw if isinstance(raw, dict) else {}
    return {k: raw[k] for k in ("bg", "accent", "text") if HEX.match(str(raw.get(k, "")))}


GEN_SYSTEM = """Você é o diretor criativo do mercadomotion.ai. Você cria PROMPTS prontos para o Mercado Estúdio,
que edita vídeos curtos de 15 segundos (5 cenas de 3s: Gancho, Problema, Solução, Benefícios, CTA).
Escreva em português do Brasil, frases curtas e de alto impacto.
Responda SOMENTE com um JSON válido neste formato:
{"title": "nome curto do vídeo", "summary": "1 frase sobre a estratégia",
 "scenes": [{"title": "texto na tela (máx. 7 palavras)", "text": "apoio (máx. 10 palavras)"}, ... exatamente 5],
 "palette": {"bg": "#RRGGBB escuro", "accent": "#RRGGBB vibrante", "text": "#RRGGBB legível"},
 "format": "9:16" | "1:1" | "16:9",
 "recommended": ["slug", "slug", "slug"],
 "tips": ["dica curta de edição", "dica de gancho", "dica de retenção"]}
Em "recommended" use SOMENTE slugs da lista de modelos fornecida, os 3 que melhor combinam."""


class GenerateIn(BaseModel):
    product: str = Field(..., min_length=2, max_length=300)
    goal: str = Field("", max_length=200)
    audience: str = Field("", max_length=200)
    tone: str = Field("Energético", max_length=40)
    format: str = Field("9:16", max_length=10)
    model: str = "chatgpt"


@router.get("/quota")
async def get_quota(member=Depends(current_member)):
    return await quota(member)


@router.post("/generate")
async def generate(body: GenerateIn, member=Depends(current_member)):
    await _spend(member, "generate")
    catalog = await db.products.find({"status": "approved", "type": {"$in": list(PRICES)}},
                                     {"_id": 0, "slug": 1, "type": 1, "title": 1, "category": 1}).to_list(120)
    lst = "\n".join(f"- {c['slug']} | {TYPE_NAMES.get(c['type'])} | {c['title']} | {c['category']}" for c in catalog)
    prompt = (f"Produto/assunto: {body.product}\nObjetivo: {body.goal or 'engajar e converter'}\n"
              f"Público: {body.audience or 'geral'}\nTom: {body.tone}\nFormato preferido: {body.format}\n\n"
              f"Modelos disponíveis (slug | tipo | título | categoria):\n{lst}")
    data = await _llm(body.model, GEN_SYSTEM, prompt)
    valid = {c["slug"] for c in catalog}
    rec = [s for s in (data.get("recommended") or []) if s in valid][:3] or [c["slug"] for c in catalog[:3]]
    doc = {"id": str(uuid.uuid4()), "user_id": member["user_id"], "model": body.model, "model_label": MODELS[body.model][2],
           "input": body.model_dump(), "title": str(data.get("title") or body.product)[:80],
           "summary": str(data.get("summary") or "")[:240], "scenes": _scenes(data.get("scenes"), 5),
           "palette": _palette(data.get("palette")),
           "format": data.get("format") if data.get("format") in ("9:16", "1:1", "16:9") else body.format,
           "recommended": rec, "tips": [str(t)[:160] for t in (data.get("tips") or [])][:4],
           "is_deleted": False, "created_at": now().isoformat()}
    await db.prompts.insert_one(doc.copy())
    await _record(member, "generate")
    return {**doc, "quota": await quota(member)}


@router.get("/history")
async def history(member=Depends(current_member)):
    return await db.prompts.find({"user_id": member["user_id"], "is_deleted": False}, {"_id": 0}) \
        .sort("created_at", -1).to_list(100)


@router.get("/item/{prompt_id}")
async def get_prompt(prompt_id: str, member=Depends(current_member)):
    p = await db.prompts.find_one({"id": prompt_id, "user_id": member["user_id"], "is_deleted": False}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Prompt não encontrado")
    return p


@router.delete("/item/{prompt_id}")
async def delete_prompt(prompt_id: str, member=Depends(current_member)):
    res = await db.prompts.update_one({"id": prompt_id, "user_id": member["user_id"], "is_deleted": False},
                                      {"$set": {"is_deleted": True}})
    if not res.modified_count:
        raise HTTPException(404, "Prompt não encontrado")
    return {"ok": True}


class ApplyIn(BaseModel):
    product_id: str
    script: Optional[str] = Field(None, max_length=4000)
    prompt_id: Optional[str] = None
    model: str = "chatgpt"


APPLY_SYSTEM = """Você edita modelos de vídeo de 15 segundos do mercadomotion.ai.
Recebe um roteiro do cliente e o modelo escolhido. Distribua a mensagem nas cenas do modelo.
Português do Brasil. Título de cena: máx. 7 palavras. Texto de apoio: máx. 10 palavras.
Responda SOMENTE com JSON válido:
{"scenes": [{"title": "...", "text": "..."}, ...], "palette": {"bg": "#RRGGBB", "accent": "#RRGGBB", "text": "#RRGGBB"},
 "chart_values": [números]}
"chart_values" só quando o modelo for de números e gráficos (mesma quantidade de valores do modelo)."""


@router.post("/apply")
async def apply(body: ApplyIn, member=Depends(current_member)):
    p = await db.products.find_one({"id": body.product_id, "status": "approved", "type": {"$in": list(PRICES)}}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Modelo não encontrado")
    n = max(1, len(p.get("preview", {}).get("scenes", [])) or 5)
    q = await quota(member)
    if q["plan"] is None:
        raise HTTPException(403, "A edição automática é exclusiva para assinantes.")
    if body.prompt_id:  # already generated (and counted) in Mercado Prompt
        pr = await db.prompts.find_one({"id": body.prompt_id, "user_id": member["user_id"], "is_deleted": False}, {"_id": 0})
        if not pr:
            raise HTTPException(404, "Prompt não encontrado")
        return {"scenes": _scenes(pr["scenes"], n), "palette": pr.get("palette", {}), "chart_values": [],
                "format": pr.get("format"), "quota": q}
    if not (body.script or "").strip() or len(body.script.strip()) < 10:
        raise HTTPException(400, "Cole um roteiro com pelo menos 10 caracteres")
    await _spend(member, "apply")
    chart = p.get("preview", {}).get("chart") or {}
    ctx = (f"Modelo: {p['title']} ({TYPE_NAMES.get(p['type'])}, categoria {p.get('category')}). "
           f"Quantidade de cenas: {n}. Cenas atuais: " +
           "; ".join(f"{s.get('label')}: {s.get('title')}" for s in p.get("preview", {}).get("scenes", [])))
    if p["type"] == "data":
        ctx += f"\nGráfico {chart.get('kind')} com {len(chart.get('values', []))} valores ({', '.join(chart.get('labels', []))})."
    data = await _llm(body.model, APPLY_SYSTEM, f"{ctx}\n\nRoteiro do cliente:\n{body.script.strip()}")
    vals = []
    if p["type"] == "data":
        with_vals = [v for v in (data.get("chart_values") or []) if isinstance(v, (int, float))]
        vals = with_vals[:len(chart.get("values", []))]
    await _record(member, "apply")
    return {"scenes": _scenes(data.get("scenes"), n), "palette": _palette(data.get("palette")), "chart_values": vals,
            "quota": await quota(member)}
