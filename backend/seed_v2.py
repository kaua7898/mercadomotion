"""Catalog v2: 15s videos — narrative templates, text motion, numbers & charts, brand mockups. Fixed price table."""
from seed_data import PAL, sc

PRICES = {"template": 99, "data": 99, "text": 150, "mockup": 199}
TYPE_NAMES = {"template": "Template narrativo", "text": "Motion de texto", "data": "Números e gráficos", "mockup": "Mockup"}
TYPES = list(PRICES.keys())
ASPECTS = ["9:16", "1:1", "16:9"]

TEXT = [
    # slug, title, subtitle, category, style, palette, scenes, tags
    ("frase-de-impacto-bold", "Frase de Impacto Bold", "Frases gigantes com marca-texto que varre a tela", "Frases de Impacto", "impact", "sun",
     sc(("Ninguém lembra do comum", "Seja lembrado."), ("Todo mundo posta igual", "E some no feed."), ("Fale com movimento", "Cada palavra pesa."), ("Ritmo • Contraste • Verdade", ""), ("Siga para mais", "@suamarca")), ["frase", "impacto", "tipografia"]),
    ("kinetic-pop-words", "Kinetic Pop Words", "Palavras que explodem uma a uma no ritmo da fala", "Tipografia Cinética", "kinetic", "lime",
     sc(("Uma palavra muda tudo", ""), ("Pare de explicar demais", ""), ("Mostre em 3 segundos", ""), ("Direto • Rápido • Memorável", ""), ("Comece agora", "mercadomotion.ai")), ["kinetic", "palavras", "reels"]),
    ("legenda-karaoke-reels", "Legenda Karaokê Reels", "Legendas palavra por palavra que seguram a atenção", "Legendas Animadas", "captions", "red",
     sc(("Você está perdendo views por isso", ""), ("Vídeo sem legenda é pulado", ""), ("85% assiste sem som", ""), ("Legenda certa prende até o fim", ""), ("Salve esse vídeo", "")), ["legenda", "karaokê", "reels"]),
    ("typewriter-tech", "Typewriter Tech", "Texto digitado com cursor piscando, estilo terminal", "Tipografia Cinética", "typewriter", "aqua",
     sc(("> iniciando sua ideia...", ""), ("> problema: ninguém entende", ""), ("> solução: mostrar, não falar", ""), ("> resultado: +3x retenção", ""), ("> mercadomotion.ai", "")), ["typewriter", "tech", "código"]),
    ("stack-manifesto", "Stack Manifesto", "Linhas empilhadas que deslizam de lados opostos", "Frases de Impacto", "stack", "orange",
     sc(("Menos ruído mais ação", ""), ("Pare de esperar o momento", ""), ("O momento é agora", ""), ("Crie publique repita", ""), ("Junte-se a nós", "")), ["manifesto", "stack", "marca"]),
    ("split-reveal-quote", "Split Reveal Quote", "Citações que se abrem ao meio com elegância", "Citações", "split", "mono",
     sc(("A simplicidade é o último grau", "da sofisticação"), ("Faça menos", "porém melhor"), ("O detalhe", "não é detalhe"), ("Design é", "como funciona"), ("Pense nisso", "@suamarca")), ["citação", "minimalista", "frase"]),
    ("citacao-filosofica", "Citação Filosófica", "Pensamentos clássicos com ritmo de cinema", "Citações", "split", "peach",
     sc(("Conhece-te a ti mesmo", "Sócrates"), ("Não é o que acontece", "é como você reage"), ("A sorte favorece", "os audazes"), ("Tudo flui", "nada permanece"), ("Reflita e compartilhe", "")), ["filosofia", "citação", "história"]),
    ("legenda-podcast-clean", "Legenda Podcast Clean", "Cortes de podcast com legendas limpas e destaque ativo", "Legendas Animadas", "captions", "ocean",
     sc(("Eu quase desisti do meu negócio", ""), ("Foram três anos sem lucro", ""), ("Até entender uma coisa", ""), ("Consistência vence talento", ""), ("Ouça o episódio completo", "")), ["podcast", "legenda", "cortes"]),
    ("mantra-motivacional", "Mantra Motivacional", "Palavras pulsantes para conteúdos de motivação", "Tipografia Cinética", "kinetic", "mint",
     sc(("Acorde Levante Faça", ""), ("Desculpas não pagam boletos", ""), ("Disciplina é liberdade", ""), ("Um dia de cada vez", ""), ("Bora", "#foco")), ["motivação", "mantra", "frases"]),
    ("anuncio-relampago", "Anúncio Relâmpago", "Avisos urgentes com tipografia pesada e ritmo rápido", "Frases de Impacto", "impact", "red",
     sc(("Atenção só hoje", ""), ("Vagas quase esgotadas", ""), ("Condição especial liberada", ""), ("Bônus • Desconto • Suporte", ""), ("Clique no link", "")), ["anúncio", "urgência", "oferta"]),
    ("lista-top-5-animada", "Lista Top 5 Animada", "Listas e rankings com linhas que entram em sequência", "Listas e Rankings", "stack", "lime",
     sc(("Top 5 hábitos de quem cresce", ""), ("1 Acordar cedo", ""), ("2 Ler todo dia", ""), ("3 Treinar o corpo", ""), ("Salve a lista", "")), ["lista", "ranking", "top 5"]),
    ("storytime-typewriter", "Storytime Typewriter", "Narrativas pessoais com texto digitado e suspense", "Histórias", "typewriter", "peach",
     sc(("Era 2019 e eu tinha R$ 50", ""), ("Ninguém acreditava em mim", ""), ("Então comecei a postar", ""), ("Hoje são 200 mil seguidores", ""), ("Siga para a parte 2", "")), ["storytime", "história", "narrativa"]),
]

DATA = [
    # slug, title, subtitle, category, chart, palette, scenes, tags
    ("contador-de-resultados", "Contador de Resultados", "Números gigantes que sobem até o resultado final", "Contadores e KPIs",
     {"kind": "counter", "values": [12480, 312, 98, 48], "labels": ["clientes", "% de crescimento", "% satisfação", "países"], "prefix": "+", "suffix": ""}, "lime",
     sc(("Resultados que falam", "Em números."), ("Clientes atendidos", ""), ("Crescimento no ano", ""), ("Satisfação comprovada", ""), ("Faça parte", "mercadomotion.ai")), ["contador", "números", "resultados"]),
    ("kpi-dashboard-cards", "KPI Dashboard Cards", "Três cards de KPI com valores contando em tempo real", "Contadores e KPIs",
     {"kind": "kpi", "values": [84000, 12400, 8], "labels": ["Receita R$", "Usuários", "Conversão %"], "prefix": "", "suffix": ""}, "aqua",
     sc(("Seu mês em 3 números", ""), ("Receita recorde", ""), ("Usuários ativos", ""), ("Conversão em alta", ""), ("Acompanhe ao vivo", "")), ["kpi", "dashboard", "métricas"]),
    ("grafico-barras-crescimento", "Gráfico de Barras Crescimento", "Barras que crescem com destaque no mês campeão", "Gráficos",
     {"kind": "bars", "values": [32, 45, 38, 62, 71, 96], "labels": ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"], "prefix": "", "suffix": "k"}, "ocean",
     sc(("6 meses de crescimento", ""), ("Começamos devagar", ""), ("Depois veio a virada", ""), ("Junho bateu recorde", ""), ("Vem crescer junto", "")), ["barras", "gráfico", "crescimento"]),
    ("linha-de-tendencia", "Linha de Tendência", "Linha que se desenha revelando a tendência de alta", "Gráficos",
     {"kind": "line", "values": [12, 18, 15, 26, 31, 29, 44, 58], "labels": ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"], "prefix": "", "suffix": "%"}, "mint",
     sc(("A tendência é clara", ""), ("Oscilações no começo", ""), ("Consistência venceu", ""), ("+58% em 8 semanas", ""), ("Seu próximo gráfico", "")), ["linha", "tendência", "dados"]),
    ("grafico-rosca-percentual", "Gráfico de Rosca Percentual", "Rosca animada com o percentual no centro", "Gráficos",
     {"kind": "donut", "values": [78, 22], "labels": ["Aprovam", "Outros"], "prefix": "", "suffix": "%"}, "orange",
     sc(("78% aprovam", "Pesquisa 2026"), ("A maioria já decidiu", ""), ("E você?", ""), ("Dados reais • Amostra ampla", ""), ("Veja o estudo", "")), ["rosca", "percentual", "pesquisa"]),
    ("comparativo-antes-depois", "Comparativo Antes e Depois", "Barras lado a lado comparando dois cenários", "Comparativos",
     {"kind": "compare", "values": [24, 91], "labels": ["Antes", "Depois"], "prefix": "", "suffix": "%"}, "red",
     sc(("Antes vs depois", ""), ("Antes: 24% de retenção", ""), ("Depois: 91%", ""), ("A diferença é o método", ""), ("Teste você também", "")), ["comparativo", "antes e depois", "resultado"]),
    ("barras-de-progresso-metas", "Barras de Progresso de Metas", "Metas com barras de progresso preenchendo em sequência", "Contadores e KPIs",
     {"kind": "progress", "values": [92, 76, 64, 48], "labels": ["Vendas", "Leads", "Engajamento", "Retenção"], "prefix": "", "suffix": "%"}, "sun",
     sc(("Metas do trimestre", ""), ("Vendas quase lá", ""), ("Leads em alta", ""), ("Foco na retenção", ""), ("Bora bater 100%", "")), ["metas", "progresso", "okr"]),
    ("contador-seguidores", "Contador de Seguidores", "Contador estilo rede social para marcos e conquistas", "Contadores e KPIs",
     {"kind": "counter", "values": [100000, 2500000, 48000, 1000], "labels": ["seguidores", "visualizações", "curtidas", "comentários"], "prefix": "", "suffix": ""}, "red",
     sc(("Chegamos a 100 mil", "Obrigado!"), ("Visualizações no mês", ""), ("Curtidas na semana", ""), ("Comentários hoje", ""), ("Rumo ao 1 milhão", "")), ["seguidores", "marco", "social"]),
    ("receita-mensal-saas", "Receita Mensal SaaS", "Linha de MRR com área preenchida e marco destacado", "Gráficos",
     {"kind": "line", "values": [8, 11, 14, 19, 27, 35, 48, 64], "labels": ["J", "F", "M", "A", "M", "J", "J", "A"], "prefix": "R$", "suffix": "k"}, "lime",
     sc(("Nosso MRR em 2026", ""), ("Começo com R$ 8k", ""), ("Product-market fit", ""), ("R$ 64k em agosto", ""), ("Construa o seu", "")), ["mrr", "saas", "receita"]),
    ("ranking-de-mercado", "Ranking de Mercado", "Barras horizontais de ranking com a sua marca no topo", "Comparativos",
     {"kind": "progress", "values": [96, 71, 58, 40], "labels": ["Sua marca", "Concorrente A", "Concorrente B", "Concorrente C"], "prefix": "", "suffix": ""}, "ocean",
     sc(("Quem lidera o mercado?", ""), ("Avaliação dos clientes", ""), ("A diferença é clara", ""), ("Primeiro lugar em 2026", ""), ("Conheça a líder", "")), ["ranking", "mercado", "comparativo"]),
    ("pesquisa-em-numeros", "Pesquisa em Números", "Rosca e porcentagens para pesquisas e enquetes", "Comparativos",
     {"kind": "donut", "values": [64, 36], "labels": ["Sim", "Não"], "prefix": "", "suffix": "%"}, "peach",
     sc(("Perguntamos a 2 mil pessoas", ""), ("64% disseram sim", ""), ("36% ainda têm dúvidas", ""), ("O mercado está mudando", ""), ("Responda nos comentários", "")), ["pesquisa", "enquete", "dados"]),
]

MOCKUPS = [
    # slug, title, subtitle, device, angle, palette, scenes, tags
    ("mockup-celular-inclinado", "Celular Inclinado", "Seu app em um celular inclinado com notificações flutuando", "phone", "tilt", "lime",
     sc(("Seu app em destaque", "mercadomotion.ai"), ("Na palma da mão", ""), ("Notificações em tempo real", ""), ("Simples • Rápido • Seu", ""), ("Baixe agora", "")), ["celular", "app", "mockup"]),
    ("mockup-celular-3d", "Celular em 3D", "Celular em perspectiva 3D com rotação suave", "phone", "iso", "aqua",
     sc(("Profundidade real", ""), ("Seu produto em 3D", ""), ("Interface viva", ""), ("Cards • Gráficos • Botões", ""), ("Experimente", "")), ["celular", "3d", "app"]),
    ("mockup-celular-close", "Celular em Close", "Close no celular revelando detalhes da interface", "phone", "close", "orange",
     sc(("Olhe de perto", ""), ("Cada detalhe importa", ""), ("Pixel perfeito", ""), ("Feito para converter", ""), ("Veja ao vivo", "")), ["close", "detalhe", "celular"]),
    ("mockup-notebook-frente", "Notebook de Frente", "Notebook frontal para SaaS, sites e dashboards", "laptop", "front", "ocean",
     sc(("Seu SaaS em tela cheia", ""), ("Dashboard ao vivo", ""), ("Tudo em um painel", ""), ("Relatórios • IA • Times", ""), ("Teste grátis", "")), ["notebook", "saas", "site"]),
    ("mockup-notebook-3d", "Notebook em 3D", "Notebook em perspectiva com a tela ganhando vida", "laptop", "iso", "mint",
     sc(("Trabalhe de qualquer lugar", ""), ("Sua plataforma em 3D", ""), ("Clareza total", ""), ("Rápido • Seguro • Bonito", ""), ("Crie sua conta", "")), ["notebook", "3d", "plataforma"]),
    ("mockup-tablet-inclinado", "Tablet Inclinado", "Tablet inclinado para apps educativos e catálogos", "tablet", "tilt", "peach",
     sc(("Aprenda em qualquer tela", ""), ("Conteúdo interativo", ""), ("Feito para tablet", ""), ("Aulas • Quiz • Progresso", ""), ("Comece hoje", "")), ["tablet", "educação", "app"]),
    ("mockup-tablet-frente", "Tablet de Frente", "Tablet frontal limpo para apresentações de produto", "tablet", "front", "sun",
     sc(("Apresente com estilo", ""), ("Seu catálogo digital", ""), ("Toque e descubra", ""), ("Produtos • Preços • Pedidos", ""), ("Peça já", "")), ["tablet", "catálogo", "apresentação"]),
    ("mockup-monitor-frente", "Monitor de Frente", "Monitor desktop para plataformas e ferramentas web", "monitor", "front", "lime",
     sc(("Sua ferramenta na tela grande", ""), ("Produtividade real", ""), ("Fluxo sem atrito", ""), ("Automação • Dados • IA", ""), ("Agende uma demo", "")), ["monitor", "desktop", "web"]),
    ("mockup-monitor-close", "Monitor em Close", "Close cinematográfico em monitor com pan lateral", "monitor", "close", "red",
     sc(("Zoom no que importa", ""), ("Métricas que vendem", ""), ("Interface premium", ""), ("Cada clique conta", ""), ("Veja a demo", "")), ["monitor", "close", "cinema"]),
    ("mockup-outdoor-cidade", "Outdoor na Cidade", "Sua marca em um outdoor iluminado na cidade", "billboard", "front", "orange",
     sc(("Sua marca em todo lugar", ""), ("Impossível não ver", ""), ("Grande como sua ideia", ""), ("Alcance • Presença • Marca", ""), ("Anuncie agora", "")), ["outdoor", "marca", "publicidade"]),
    ("mockup-outdoor-inclinado", "Outdoor Inclinado", "Outdoor em perspectiva com luzes acendendo", "billboard", "tilt", "ocean",
     sc(("Do digital para a rua", ""), ("Campanha que aparece", ""), ("Sua mensagem gigante", ""), ("Visível dia e noite", ""), ("Fale com a gente", "")), ["outdoor", "campanha", "perspectiva"]),
]

CAT_WHEN = {
    "SaaS Promo": "lançamentos de software, demos rápidas e anúncios de novas funções",
    "App Showcase": "lançar um app, mostrar telas e gerar downloads",
    "Tipografia Cinética": "aberturas, manifestos e frases que precisam de peso",
    "Social Reels": "Reels, TikTok e Shorts que precisam prender nos 3 primeiros segundos",
    "Anúncios & UGC": "anúncios pagos e provas sociais com cara de conteúdo nativo",
    "E-commerce": "drops, ofertas relâmpago e lançamentos de produto",
    "Logo Reveal": "abrir e fechar vídeos com a sua marca",
    "YouTube": "intros e vinhetas de canal",
    "Infográficos": "explicar dados e conceitos de forma visual",
    "Fintech": "bancos digitais, cartões e produtos financeiros",
    "Imobiliário": "apresentar imóveis e gerar visitas",
    "Infoprodutos": "lançamentos de cursos e mentorias",
    "Eventos": "contagem regressiva para lives, eventos e lançamentos",
    "Agências": "apresentar portfólio e serviços",
    "Elementos": "nomes, callouts e legendas em vídeos maiores",
    "Frases de Impacto": "frases de marca, avisos e chamadas que precisam parar o scroll",
    "Legendas Animadas": "falas, cortes e vídeos assistidos sem som",
    "Citações": "citações, reflexões e conteúdos de filosofia e história",
    "Listas e Rankings": "tops, rankings e listas que geram salvamentos",
    "Histórias": "storytime e narrativas pessoais em série",
    "Contadores e KPIs": "marcos, conquistas e resultados que impressionam",
    "Gráficos": "mostrar crescimento, tendências e dados de negócio",
    "Comparativos": "antes e depois, nós vs concorrência e pesquisas",
    "Mockups": "mostrar seu app, site ou marca em telas reais",
}

HOOKS = {
    "template": "Abra com uma pergunta ou dor do público na cena de gancho — nada de logo no primeiro segundo.",
    "text": "Comece com a palavra mais forte da frase; a primeira palavra precisa fazer sentido sozinha.",
    "data": "Mostre o número final logo no início e depois explique como chegou nele.",
    "mockup": "Revele a tela já em movimento: notificação ou card surgindo prende mais que uma tela parada.",
}
RETENTION = {
    "template": "Cenas de 3s com mudança visual a cada corte mantêm a curva de retenção estável até o CTA.",
    "text": "Vídeos com legenda palavra por palavra retêm até 2x mais quando assistidos sem som.",
    "data": "Números contando criam expectativa: o público espera o valor final antes de rolar.",
    "mockup": "Movimento de câmera contínuo (push-in) dá sensação de produto premium e reduz o abandono.",
}


def tips_for(ptype: str, category: str, aspects=None) -> dict:
    when = CAT_WHEN.get(category, CAT_WHEN.get("Mockups") if ptype == "mockup" else "conteúdos curtos para redes sociais")
    fmt = "9:16 para Reels, TikTok e Shorts; 1:1 para feed e anúncios; 16:9 para YouTube e sites."
    if ptype == "mockup":
        fmt = "16:9 para sites e YouTube; 9:16 para stories e Reels com o aparelho em destaque."
    return {"when": f"Use para {when}.", "hook": HOOKS.get(ptype, HOOKS["template"]), "format": fmt,
            "retention": RETENTION.get(ptype, RETENTION["template"])}


def text_docs():
    for slug, title, sub, cat, style, pal, scenes, tags in TEXT:
        yield {"slug": slug, "type": "text", "title": title, "subtitle": sub, "category": cat, "tags": tags,
               "preview": {"variant": "bold", "mockup": "type", "style": style, "palette": PAL[pal], "scenes": scenes}}


def data_docs():
    for slug, title, sub, cat, chart, pal, scenes, tags in DATA:
        yield {"slug": slug, "type": "data", "title": title, "subtitle": sub, "category": cat, "tags": tags,
               "preview": {"variant": "saas", "mockup": "chart", "chart": chart, "palette": PAL[pal], "scenes": scenes}}


def mockup_docs():
    for slug, title, sub, device, angle, pal, scenes, tags in MOCKUPS:
        yield {"slug": slug, "type": "mockup", "title": title, "subtitle": sub, "category": "Mockups", "tags": tags,
               "preview": {"variant": "saas", "mockup": "device", "device": device, "angle": angle,
                           "palette": PAL[pal], "scenes": scenes}}
