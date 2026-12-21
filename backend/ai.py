"""AI model registry (Emergent Universal Key). Generation lives in prompt.py (Mercado Prompt)."""
from fastapi import APIRouter

router = APIRouter(prefix="/api")

MODELS = {
    "chatgpt": ("openai", "gpt-5.5", "ChatGPT (GPT-5.5)"),
    "gemini": ("gemini", "gemini-3.5-flash", "Gemini 3.5 Flash"),
    "gemini_pro": ("gemini", "gemini-3.1-pro-preview", "Gemini 3.1 Pro"),
    "claude": ("anthropic", "claude-sonnet-5-5", "Claude Sonnet"),
}


@router.get("/ai/models")
async def ai_models():
    return {"models": [{"id": k, "label": v[2]} for k, v in MODELS.items()]}
