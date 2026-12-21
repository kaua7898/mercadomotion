"""Distinct preview art for plugins and external tools (v2)."""
from seed_data import PAL, sc

PREVIEWS_V2 = {
    "automotion-text-animator": ("type", "bold", "lime", sc(("Texto que dança sozinho", "1 clique no After Effects"), ("Keyframe por keyframe?", "Nunca mais."), ("Selecione. Execute. Pronto.", "6 estilos de animação"), ("Pop • Slide • Blur", "Typewriter • Bounce • Mask"), ("Anime agora", "Script .jsx"))),
    "mockup-replacer-pro": ("phone", "saas", "ocean", sc(("Troque todas as telas", "De uma vez só"), ("20 comps para atualizar?", "Uma por uma, não."), ("REPLACE_* em lote", "Escala automática"), ("Prints • Vídeos • Logos", "Qualquer footage"), ("Substitua agora", "Script .jsx"))),
    "render-queue-booster": ("code", "minimal", "aqua", sc(("Render em lote, sem dor", "16:9 • 9:16 • 1:1"), ("Nomear arquivo por arquivo", "Erro na certa."), ("Fila pronta em 1 clique", "Nomes padronizados"), ("Comp + formato + data", "Organizado"), ("Renderize agora", "Script .jsx"))),
    "kinetic-expressions-kit": ("code", "bold", "sun", sc(("25 expressões prontas", "Copie e cole"), ("Decorar expressão?", "Pra quê."), ("Bounce • Loop • Wiggle", "Comentadas"), ("Contadores • Typewriter", "Inertia"), ("Baixe o kit", "AE 2020+"))),
    "trilhas-premium-pass": ("social", "bold", "red", sc(("Trilha certa, vídeo viral", "12 meses de acesso"), ("Música genérica mata o vídeo", "E o alcance."), ("Trilhas + SFX premium", "Para motion"), ("Comercial • Redes • Ads", "Licenciado"), ("Libere seu acesso", "Entrega por e-mail"))),
    "fontes-display-pass": ("type", "minimal", "mono", sc(("Tipografia que impõe", "Fontes display"), ("Fonte padrão = vídeo comum", ""), ("Títulos com personalidade", "Licença comercial"), ("Títulos • Legendas • Logos", ""), ("Pegue o pass", "Entrega por e-mail"))),
    "render-cloud-50h": ("dashboard", "saas", "mint", sc(("50h de render na nuvem", "Seu PC livre"), ("Render travando sua máquina?", "Horas paradas."), ("Envie e continue criando", "Render em nuvem"), ("4K • Fila • Notificação", "6 meses de validade"), ("Comece a renderizar", "Credenciais após compra"))),
    "stock-footage-4k-pass": ("browser", "ecom", "peach", sc(("Footage 4K ilimitado", "Para seus templates"), ("Banco caro por clipe", "Orçamento estoura."), ("Um pass. Tudo liberado.", "12 meses"), ("4K • Comercial • Busca rápida", ""), ("Libere o acesso", "Entrega por e-mail"))),
}


def preview_for(slug):
    m = PREVIEWS_V2.get(slug)
    if not m:
        return None
    mockup, variant, pal, scenes = m
    return {"variant": variant, "mockup": mockup, "palette": PAL[pal], "scenes": scenes}
