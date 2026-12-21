"""Original catalog of mercadomotion.ai (house items). Each template carries a code-built narrative preview config."""

PAL = {
    "lime": {"bg": "#0B0B10", "surface": "#151524", "accent": "#D7FF2F", "accent2": "#2EE9C6", "text": "#F5F6FA"},
    "orange": {"bg": "#0E0A08", "surface": "#1C1410", "accent": "#FF5A1F", "accent2": "#FFC93C", "text": "#FFF7F0"},
    "aqua": {"bg": "#061113", "surface": "#0E1F22", "accent": "#2EE9C6", "accent2": "#D7FF2F", "text": "#EFFFFB"},
    "ocean": {"bg": "#060B16", "surface": "#0F1A2E", "accent": "#3DA9FF", "accent2": "#2EE9C6", "text": "#EEF5FF"},
    "peach": {"bg": "#140C0A", "surface": "#24160F", "accent": "#FFB38A", "accent2": "#FF5A1F", "text": "#FFF4EE"},
    "red": {"bg": "#0F0607", "surface": "#1E0D10", "accent": "#FF3B5C", "accent2": "#FFC93C", "text": "#FFF1F3"},
    "sun": {"bg": "#0F0D05", "surface": "#1E1A0B", "accent": "#FFD23F", "accent2": "#FF5A1F", "text": "#FFFBEB"},
    "mono": {"bg": "#F4F4F0", "surface": "#FFFFFF", "accent": "#0B0B10", "accent2": "#FF5A1F", "text": "#0B0B10"},
    "mint": {"bg": "#07110C", "surface": "#0F2119", "accent": "#2FE38C", "accent2": "#D7FF2F", "text": "#F0FFF7"},
}


def sc(*items):
    labels = ["Gancho", "Problema", "Solução", "Benefícios", "CTA"]
    kinds = ["hook", "problem", "solution", "features", "cta"]
    return [{"kind": kinds[i], "label": labels[i], "title": t, "text": x} for i, (t, x) in enumerate(items)]


T = [
    # slug, title, subtitle, category, mockup, variant, palette, aspects, duration, price, featured, scenes, tags
    ("launch-narrativo-saas", "Launch Narrativo SaaS", "Lance seu software com uma história que prende do primeiro frame", "SaaS Promo", "dashboard", "saas", "lime", ["16:9", "9:16"], "0:30", 6900, True,
     sc(("Seu time ainda trabalha assim?", "Planilhas, abas e caos."), ("Tarefas perdidas. Prazos estourados.", "O custo invisível do improviso."), ("Conheça o Flowdesk", "Tudo em um só painel."), ("Automação • Relatórios • IA", "Resultados em tempo real."), ("Teste grátis hoje", "flowdesk.app")), ["saas", "lançamento", "dashboard"]),
    ("dashboard-story-pro", "Dashboard Story Pro", "Métricas que contam histórias: gráficos animados e cards flutuantes", "SaaS Promo", "dashboard", "minimal", "aqua", ["16:9", "1:1"], "0:45", 7900, True,
     sc(("Dados não mentem", "Mas precisam ser vistos."), ("Relatórios que ninguém lê", "Decisões no escuro."), ("Insights em 1 clique", "Seu painel, vivo."), ("+312% de clareza", "KPIs, metas, alertas."), ("Agende uma demo", "Comece agora")), ["dados", "analytics", "kpi"]),
    ("app-reveal-phone", "App Reveal Phone 3D", "Revele seu app com rotação de celular, telas e notificações", "App Showcase", "phone", "bold", "orange", ["9:16", "16:9"], "0:20", 5900, True,
     sc(("Chegou o app que faltava", "Na palma da mão."), ("Mil apps. Nenhum resolve.", "Cansou de alternar?"), ("Um app. Tudo resolvido.", "Simples assim."), ("Rápido • Seguro • Bonito", "Feito para você."), ("Baixe grátis", "App Store • Google Play")), ["app", "mobile", "lançamento"]),
    ("feature-walkthrough", "Feature Walkthrough", "Tour guiado pelo seu produto com cursor animado e zoom em telas", "SaaS Promo", "browser", "saas", "ocean", ["16:9"], "0:40", 6400, False,
     sc(("Veja como funciona", "Em 30 segundos."), ("Ferramentas complicadas", "Onboarding infinito."), ("Clique. Arraste. Pronto.", "Fluxo intuitivo."), ("Integrações • Atalhos • Times", "Tudo conectado."), ("Crie sua conta", "É grátis")), ["tutorial", "produto", "browser"]),
    ("kinetic-manifesto", "Kinetic Manifesto", "Tipografia cinética gigante para manifestos de marca e aberturas", "Tipografia Cinética", "type", "bold", "sun", ["16:9", "9:16", "1:1"], "0:30", 4900, True,
     sc(("Nós não seguimos tendências", "Nós criamos."), ("O mundo está barulhento", "Todos falam igual."), ("Então fale diferente", "Com movimento."), ("Ousadia • Ritmo • Verdade", "Sua marca em ação."), ("Junte-se ao movimento", "#suamarca")), ["tipografia", "manifesto", "marca"]),
    ("reels-hook-machine", "Reels Hook Machine", "Ganchos de 3 segundos que seguram o scroll em Reels e TikTok", "Social Reels", "social", "bold", "red", ["9:16"], "0:15", 3900, True,
     sc(("PARE de rolar agora", "Isso vai mudar seu dia."), ("Você posta e ninguém vê?", "O algoritmo te ignora."), ("O segredo é o gancho", "3 segundos. Só isso."), ("Mais views • Mais seguidores", "Mais vendas."), ("Salve e compartilhe", "@seuperfil")), ["reels", "tiktok", "gancho"]),
    ("ugc-ads-converter", "UGC Ads Converter", "Anúncios estilo UGC com legendas dinâmicas, stickers e prova social", "Anúncios & UGC", "social", "saas", "peach", ["9:16", "1:1"], "0:20", 4400, False,
     sc(("Eu não acreditava até testar", "Real, sem filtro."), ("Gastei muito com coisa ruim", "Promessas vazias."), ("Aí conheci este produto", "E tudo mudou."), ("★★★★★ 4.9 de 12 mil", "Clientes reais."), ("Use o cupom MOTION10", "Link na bio")), ["ugc", "ads", "anúncio"]),
    ("ecommerce-drop", "E-commerce Drop", "Lançamento de produto com cards de preço, zoom e CTA pulsante", "E-commerce", "product", "ecom", "orange", ["9:16", "1:1", "16:9"], "0:15", 4900, True,
     sc(("O drop mais esperado", "Chegou."), ("Estoque limitado", "Quem piscar perde."), ("Novo Air Runner X", "Leve. Rápido. Seu."), ("Frete grátis • 12x • Troca fácil", "Compra segura."), ("Compre agora", "R$ 299,90")), ["loja", "produto", "oferta"]),
    ("logo-pulse-reveal", "Logo Pulse Reveal", "Revelação de logo com pulsos de luz, partículas e glitch suave", "Logo Reveal", "logo", "minimal", "lime", ["16:9", "1:1", "9:16"], "0:08", 2900, False,
     sc(("Prepare-se", ""), ("Energia", "Acumulando..."), ("SUA MARCA", ""), ("Desde 2024", ""), ("suamarca.com", "")), ["logo", "intro", "marca"]),
    ("youtube-intro-hyper", "YouTube Intro Hyper", "Intro rápida para canais com cortes, flashes e nome do canal", "YouTube", "type", "bold", "red", ["16:9"], "0:10", 2900, False,
     sc(("Bem-vindo ao canal", ""), ("Sem enrolação", "Direto ao ponto."), ("Canal Motion Lab", ""), ("Toda terça e sexta", "Vídeos novos."), ("Inscreva-se", "Ative o sininho")), ["youtube", "intro", "canal"]),
    ("infografico-em-movimento", "Infográfico em Movimento", "Números e gráficos animados para explicar qualquer assunto", "Infográficos", "dashboard", "minimal", "ocean", ["16:9", "1:1"], "0:35", 5400, False,
     sc(("Você sabia?", "Os números surpreendem."), ("78% ignoram este dado", "E pagam caro."), ("Veja o gráfico", "A virada acontece aqui."), ("3x mais rápido • 50% mais barato", "Comprovado."), ("Saiba mais", "fonte: seu estudo")), ["infográfico", "dados", "educação"]),
    ("fintech-trust", "Fintech Trust", "Narrativa de confiança para bancos digitais, cartões e investimentos", "Fintech", "phone", "saas", "mint", ["9:16", "16:9"], "0:25", 6400, True,
     sc(("Seu dinheiro merece mais", "Muito mais."), ("Taxas escondidas", "Filas e burocracia."), ("Conta digital Nuvo", "Zero tarifa."), ("Pix • Cartão • Rendimento", "Tudo no app."), ("Abra sua conta", "Em 5 minutos")), ["fintech", "banco", "app"]),
    ("startup-pitch-motion", "Startup Pitch Motion", "Seu pitch deck vira vídeo: problema, mercado, tração e time", "SaaS Promo", "browser", "minimal", "mono", ["16:9"], "0:60", 7400, False,
     sc(("Um mercado de R$ 40 bi", "Sem solução real."), ("O problema é enorme", "E todo mundo sente."), ("Nossa solução", "Simples e escalável."), ("+18k usuários • +40% MoM", "Tração real."), ("Vamos conversar", "invest@startup.com")), ["pitch", "startup", "investidor"]),
    ("black-friday-shock", "Black Friday Shock", "Ofertas explosivas com contagem regressiva e preços riscados", "E-commerce", "product", "ecom", "sun", ["9:16", "1:1"], "0:15", 3900, True,
     sc(("BLACK FRIDAY", "Começou."), ("Só até meia-noite", "Depois, nunca mais."), ("Até 70% OFF", "Em tudo."), ("Frete grátis • Cupom extra", "Brindes exclusivos."), ("Corre que acaba", "loja.com/black")), ["black friday", "oferta", "promoção"]),
    ("podcast-clip-kinetic", "Podcast Clip Kinetic", "Cortes de podcast com legendas palavra por palavra e waveform", "Social Reels", "social", "minimal", "aqua", ["9:16", "1:1"], "0:30", 3400, False,
     sc(("“Isso mudou minha carreira”", "Ep. 42"), ("Eu quase desisti", "Foram 3 anos difíceis."), ("Até entender isso", "Consistência vence talento."), ("Ouça o episódio completo", "Spotify • YouTube"), ("Siga o podcast", "@seupodcast")), ["podcast", "cortes", "legenda"]),
    ("real-estate-tour-ui", "Real Estate Tour UI", "Imóveis com cards de preço, mapa, metragem e tour em telas", "Imobiliário", "phone", "ecom", "peach", ["9:16", "16:9"], "0:30", 5400, False,
     sc(("Seu novo endereço", "Te esperando."), ("Procurar imóvel cansa", "Visitas sem fim."), ("Residencial Aurora", "3 suítes • 142m²"), ("Lazer completo • Vista mar", "Pronto para morar."), ("Agende sua visita", "(11) 99999-0000")), ["imóvel", "corretor", "tour"]),
    ("curso-online-launch", "Curso Online Launch", "Lançamento de infoproduto com módulos, depoimentos e bônus", "Infoprodutos", "browser", "bold", "lime", ["16:9", "9:16"], "0:45", 5900, True,
     sc(("Aprenda motion em 30 dias", "Do zero ao pro."), ("Tutoriais soltos não funcionam", "Você trava sempre."), ("Método Motion Pro", "Passo a passo."), ("12 módulos • Bônus • Certificado", "Acesso vitalício."), ("Inscrições abertas", "Vagas limitadas")), ["curso", "infoproduto", "lançamento"]),
    ("ai-product-explainer", "AI Product Explainer", "Explique seu produto de IA com prompts digitando e respostas surgindo", "SaaS Promo", "browser", "saas", "aqua", ["16:9", "9:16"], "0:30", 6900, True,
     sc(("E se a IA fizesse isso por você?", "Em segundos."), ("Horas em tarefas repetitivas", "Todo santo dia."), ("Digite. A IA resolve.", "Prompt → resultado."), ("Textos • Imagens • Automações", "Um só lugar."), ("Experimente grátis", "suaia.ai")), ["ia", "saas", "explainer"]),
    ("testimonial-wall", "Testimonial Wall", "Mural animado de depoimentos com avatares, estrelas e prints", "Anúncios & UGC", "social", "minimal", "ocean", ["16:9", "9:16", "1:1"], "0:20", 3900, False,
     sc(("Não acredite em nós", "Acredite neles."), ("Promessas são fáceis", "Resultados, não."), ("+2.000 clientes felizes", "E contando."), ("★ 4.9 • 98% recomendam", "Prova social real."), ("Seja o próximo", "Comece hoje")), ["depoimentos", "prova social", "ads"]),
    ("event-countdown", "Event Countdown", "Contagem regressiva para eventos, lives e lançamentos", "Eventos", "type", "bold", "orange", ["9:16", "16:9", "1:1"], "0:15", 2900, False,
     sc(("Faltam 3 dias", "Prepare-se."), ("Você não vai querer perder", "Sério."), ("Motion Summit 2026", "São Paulo • Online"), ("20 palestras • 8h de conteúdo", "Networking."), ("Garanta seu ingresso", "summit.com")), ["evento", "countdown", "live"]),
    ("delivery-app-promo", "Delivery App Promo", "Promo de app de delivery com rotas, pedidos e notificações", "App Showcase", "phone", "ecom", "red", ["9:16", "16:9"], "0:20", 4900, False,
     sc(("Fome? Resolvido.", "Em 20 minutos."), ("Esperar 1 hora? Nunca mais", "Chega de atraso."), ("Peça no Rapi", "Rastreio ao vivo."), ("Cupons • Frete grátis • Pix", "Fácil demais."), ("Baixe o app", "Primeiro pedido grátis")), ["delivery", "app", "food"]),
    ("agency-showreel-grid", "Agency Showreel Grid", "Showreel em grid dinâmico com seus trabalhos e clientes", "Agências", "browser", "minimal", "mono", ["16:9", "1:1"], "0:40", 6400, False,
     sc(("Nós fazemos marcas se moverem", "Literalmente."), ("Conteúdo parado não vende", "Não hoje."), ("Estúdio Kinética", "Motion • Branding • 3D"), ("+120 marcas • 14 prêmios", "Desde 2015."), ("Vamos criar juntos", "ola@kinetica.studio")), ["agência", "showreel", "portfólio"]),
    ("minimal-brand-story", "Minimal Brand Story", "História de marca minimalista e elegante com tipografia refinada", "Tipografia Cinética", "type", "minimal", "mono", ["16:9", "9:16", "1:1"], "0:30", 4400, False,
     sc(("Tudo começou com uma ideia", "Simples."), ("O mundo pedia menos", "Menos ruído."), ("Então criamos o essencial", "Com propósito."), ("Design • Qualidade • Tempo", "Nossos pilares."), ("Conheça nossa história", "marca.co")), ["minimalista", "marca", "elegante"]),
    ("lower-thirds-saas", "Lower Thirds SaaS", "Kit de legendas, nomes e callouts animados no estilo interface", "Elementos", "browser", "saas", "lime", ["16:9", "9:16"], "0:10", 2400, False,
     sc(("Ana Souza", "CEO • Flowdesk"), ("Callout de destaque", "Aponte o que importa."), ("Novo recurso", "Badge animado."), ("Lista • Tags • Setas", "30 elementos."), ("Arraste e solte", "Pronto.")), ["lower third", "legenda", "elementos"]),
]

PACKS = [
    ("pack-saas-motion-completo", "Pack SaaS Motion Completo", "7 templates narrativos para lançar, explicar e vender software", "SaaS Promo", 19900,
     ["launch-narrativo-saas", "dashboard-story-pro", "feature-walkthrough", "ai-product-explainer", "startup-pitch-motion", "lower-thirds-saas", "infografico-em-movimento"], "lime", "dashboard"),
    ("pack-social-reels-916", "Pack Social Reels 9:16", "6 templates verticais com ganchos, UGC e cortes de podcast", "Social Reels", 12900,
     ["reels-hook-machine", "ugc-ads-converter", "podcast-clip-kinetic", "testimonial-wall", "event-countdown", "kinetic-manifesto"], "red", "social"),
    ("pack-lancamento-ecommerce", "Pack Lançamento E-commerce", "5 templates para drops, ofertas e apps de compra", "E-commerce", 11900,
     ["ecommerce-drop", "black-friday-shock", "delivery-app-promo", "app-reveal-phone", "real-estate-tour-ui"], "orange", "product"),
    ("mega-pack-narrativo", "Mega Pack Narrativo", "Todos os 24 templates da casa + atualizações futuras do pack", "Mega Packs", 39900,
     [t[0] for t in T], "aqua", "dashboard"),
]

PLUGINS = [
    ("automotion-text-animator", "AutoMotion Text Animator", "Script para After Effects que anima textos palavra por palavra em 1 clique", 4900, "text_animator",
     ["Script .jsx para After Effects 2020+", "6 estilos: pop, slide, blur, typewriter, bounce, mask", "Controle de atraso entre palavras", "Guia de instalação"]),
    ("mockup-replacer-pro", "Mockup Replacer Pro", "Substitui telas de mockups em todas as comps com o item selecionado", 3900, "mockup_replacer",
     ["Script .jsx para After Effects", "Troca camadas REPLACE_* em lote", "Ajuste automático de escala", "Guia de uso"]),
    ("render-queue-booster", "Render Queue Booster", "Envia comps selecionadas para a fila de render com nomes e formatos padronizados", 2900, "render_booster",
     ["Script .jsx para After Effects", "Nomeia arquivos por comp + data", "Formatos 16:9 / 9:16 / 1:1 em lote", "Guia de uso"]),
    ("kinetic-expressions-kit", "Kinetic Expressions Kit", "Biblioteca de expressões prontas: bounce, inertia, wiggle suave, loop e contadores", 2400, "expressions",
     ["Arquivo .txt com 25 expressões comentadas", "Script .jsx que aplica bounce na seleção", "Exemplos de uso", "Compatível AE 2020+"]),
]

TOOLS = [
    ("trilhas-premium-pass", "Trilhas Premium Pass", "Acesso a biblioteca de trilhas e SFX para motion por 12 meses", 9900,
     ["Licença individual 12 meses", "Uso comercial em redes sociais", "Entrega do acesso por e-mail"]),
    ("fontes-display-pass", "Fontes Display Pass", "Pacote de acesso a fontes display licenciadas para tipografia cinética", 7900,
     ["Licença de uso comercial", "Fontes para títulos e legendas", "Entrega do acesso por e-mail"]),
    ("render-cloud-50h", "Render Cloud 50h", "50 horas de render em nuvem para seus projetos After Effects", 14900,
     ["50 horas de render", "Validade de 6 meses", "Credenciais entregues após a compra"]),
    ("stock-footage-4k-pass", "Stock Footage 4K Pass", "Acesso a banco de vídeos 4K para compor seus templates", 11900,
     ["Licença 12 meses", "Download em 4K", "Entrega do acesso por e-mail"]),
]
