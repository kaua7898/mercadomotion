import json
import logging
import os
import uuid
from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone

from db import db
from payments import active_subscription
from roles import current_member

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api")
FREE_DAILY = 3

MODELS = {
    "chatgpt": ("openai", "gpt-5.5", "ChatGPT (GPT-5.5)"),
    "gemini": ("gemini", "gemini-3.5-flash", "Gemini 3.5 Flash"),
    "gemini_pro": ("gemini", "gemini-3.1-pro-preview", "Gemini 3.1 Pro"),
    "claude": ("anthropic", "claude-sonnet-5-5", "Claude Sonnet"),
}

SYSTEM_PROMPT = """Você é o roteirista-chefe do mercadomotion.ai, especialista em vídeos de MOTION NARRATIVO estilo SaaS
(mockups de apps, dashboards, telas de celular, tipografia cinética e texto imersivo).
Escreva SEMPRE em português do Brasil, com frases curtas e de alto impacto.

Estruture o roteiro em cenas seguindo o arco: GANCHO → PROBLEMA → SOLUÇÃO → BENEFÍCIOS → CTA.
Para cada cena, use este formato em markdown:

### Cena N — NOME (00:00–00:03)
- **Texto na tela:** (máx. 7 palavras, impactante)
- **Narração:** (1–2 frases)
- **Motion/Mockup:** (o que anima: ex. dashboard surge com zoom, cards flutuam, celular gira)
- **Referência personalizada:** (onde inserir print/logo/vídeo do cliente)

Ao final, inclua uma seção "### Dicas de edição" com 3 bullets (ritmo, trilha, transições).
Termine EXATAMENTE com estas duas linhas (sem markdown extra):
[HEADLINE] título principal curto para o template (máx. 6 palavras)
[SUBTITULO] subtítulo curto (máx. 12 palavras)"""


class ScriptRequest(BaseModel):
    briefing: str = Field(..., min_length=5, max_length=2000)
    platform: str = Field("Reels / TikTok (9:16)", max_length=60)
    duration: str = Field("30s", max_length=20)
    tone: str = Field("Energético", max_length=40)
    model: str = "chatgpt"
    template_id: str | None = None


@router.get("/ai/models")
async def ai_models():
    return {"models": [{"id": k, "label": v[2]} for k, v in MODELS.items()], "free_daily": FREE_DAILY}


async def _quota(member: dict) -> dict:
    sub = await active_subscription(member["user_id"])
    unlimited = bool(sub) or member["role"] in ("admin", "creator")
    since = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
    used = await db.scripts.count_documents({"user_id": member["user_id"], "created_at": {"$gte": since}})
    return {"unlimited": unlimited, "used": used, "limit": FREE_DAILY,
            "remaining": None if unlimited else max(0, FREE_DAILY - used)}


@router.get("/ai/quota")
async def ai_quota(member=Depends(current_member)):
    return await _quota(member)


@router.post("/ai/roteiro")
async def generate_script(req: ScriptRequest, member=Depends(current_member)):
    if req.model not in MODELS:
        raise HTTPException(400, "Modelo inválido")
    q = await _quota(member)
    if not q["unlimited"] and q["remaining"] <= 0:
        raise HTTPException(402, "Você usou seus roteiros grátis de hoje. Assine o Ilimitado para gerar sem limites.")
    tpl_ctx = ""
    tpl = None
    if req.template_id:
        tpl = await db.products.find_one({"id": req.template_id, "status": "approved"}, {"_id": 0})
        if tpl:
            scenes = "; ".join(f"{s.get('label')}: {s.get('title')}" for s in tpl.get("preview", {}).get("scenes", []))
            tpl_ctx = (f"\nAdapte o roteiro ao template \"{tpl['title']}\" (categoria {tpl.get('category')}, "
                       f"mockup {tpl.get('preview', {}).get('mockup')}). Cenas do template: {scenes}.")
    provider, model, label = MODELS[req.model]
    prompt = (f"Briefing do vídeo: {req.briefing}\nPlataforma/formato: {req.platform}\nDuração: {req.duration}\n"
              f"Tom: {req.tone}{tpl_ctx}")
    chat = LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=str(uuid.uuid4()),
                   system_message=SYSTEM_PROMPT).with_model(provider, model)
    script_id = str(uuid.uuid4())

    async def events():
        reply = []
        try:
            async for ev in chat.stream_message(UserMessage(text=prompt)):
                if isinstance(ev, TextDelta):
                    reply.append(ev.content)
                    yield f"data: {json.dumps({'delta': ev.content})}\n\n"
                elif isinstance(ev, StreamDone):
                    break
            text = "".join(reply)
            doc = {"id": script_id, "user_id": member["user_id"], "briefing": req.briefing, "platform": req.platform,
                   "duration": req.duration, "tone": req.tone, "model": req.model, "model_label": label,
                   "template_id": tpl["id"] if tpl else None, "template_slug": tpl["slug"] if tpl else None,
                   "content": text, "created_at": datetime.now(timezone.utc).isoformat()}
            await db.scripts.insert_one(doc.copy())
            yield f"data: {json.dumps({'done': True, 'id': script_id})}\n\n"
        except Exception as e:
            logger.error("roteiro stream failed: %s", e)
            msg = "Falha ao gerar o roteiro. Tente novamente."
            if "budget" in str(e).lower() or "402" in str(e):
                msg = "Saldo da chave de IA esgotado. O administrador precisa recarregar o saldo."
            yield f"data: {json.dumps({'error': msg})}\n\n"

    return StreamingResponse(events(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@router.get("/ai/roteiros")
async def list_scripts(member=Depends(current_member)):
    return await db.scripts.find({"user_id": member["user_id"], "is_deleted": {"$ne": True}},
                                 {"_id": 0}).sort("created_at", -1).to_list(100)


@router.delete("/ai/roteiros/{script_id}")
async def delete_script(script_id: str, member=Depends(current_member)):
    res = await db.scripts.update_one({"id": script_id, "user_id": member["user_id"], "is_deleted": {"$ne": True}},
                                      {"$set": {"is_deleted": True}})
    if not res.modified_count:
        raise HTTPException(404, "Não encontrado")
    return {"ok": True}
