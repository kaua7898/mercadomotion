{
  "brand": {
    "name": "mercadomotion.ai",
    "positioning": "Marketplace premium (estilo Envato + Motionvid/AutoAE) para templates narrativos de motion, packs e ferramentas premium — com pré-visualização imersiva e personalização ao vivo.",
    "attributes": [
      "dopaminérgico (energia alta, sem poluição)",
      "premium/tech (acabamento de produto)",
      "criativo/editorial (tipografia forte + grid preciso)",
      "confiável (licenças claras, checkout limpo)",
      "rápido (prévia leve, performance-first)"
    ],
    "language": "pt-BR",
    "currency": "BRL"
  },

  "design_personality": {
    "style_fusion": [
      "Layout marketplace (Envato Elements): navegação clara + filtros fortes + cards consistentes",
      "Energia de landing dopaminérgica: marquee duplo, contadores animados, microinterações elásticas",
      "Editorial/tech: títulos com fonte display geométrica + corpo super legível",
      "Glassmorphism disciplinado: apenas overlays e cards de destaque (sem prejudicar leitura)",
      "Motion-first: capas vivas (hover-to-play) e previews CSS/Framer Motion (sem depender de vídeo)"
    ],
    "do_not": [
      "Não usar roxo (especialmente em gradientes)",
      "Não usar gradientes escuros/saturados (regra de gradiente no final do arquivo)",
      "Não centralizar todo o app (evitar leitura artificial)",
      "Não usar transição universal (transition: all)",
      "Não usar emojis como ícones"
    ]
  },

  "typography": {
    "google_fonts": {
      "heading": {
        "family": "Space Grotesk",
        "weights": ["500", "600", "700"],
        "usage": "H1/H2, números grandes, labels de seção"
      },
      "body": {
        "family": "Figtree",
        "weights": ["400", "500", "600"],
        "usage": "texto corrido, UI, descrições, tabelas"
      },
      "mono": {
        "family": "IBM Plex Mono",
        "weights": ["400", "500"],
        "usage": "tags técnicas (ex: 9:16), timecode, IDs, snippets de licença"
      }
    },
    "tailwind_type_scale": {
      "h1": "text-4xl sm:text-5xl lg:text-6xl tracking-tight",
      "h2": "text-base md:text-lg text-muted-foreground",
      "section_title": "text-xl sm:text-2xl font-semibold tracking-tight",
      "card_title": "text-base font-semibold",
      "body": "text-sm sm:text-base leading-relaxed",
      "small": "text-xs text-muted-foreground"
    },
    "type_rules": [
      "Títulos curtos e agressivos (3–7 palavras). Subtítulo explica valor em 1–2 linhas.",
      "Use números grandes (ex: +1.200 templates) com Space Grotesk 700.",
      "Evitar ALL CAPS em parágrafos; usar apenas em badges/tags."
    ]
  },

  "color_system": {
    "mode": "dark-first (criativo), com superfícies legíveis e cards sólidos",
    "tokens_css_custom_properties": {
      "note": "Atualizar /app/frontend/src/index.css em :root e .dark. Preferir rodar o app em .dark por padrão.",
      "css": ":root {\n  --background: 220 20% 98%;\n  --foreground: 222 47% 11%;\n}\n.dark {\n  --background: 240 10% 4%;\n  --foreground: 0 0% 98%;\n\n  --card: 240 10% 7%;\n  --card-foreground: 0 0% 98%;\n\n  --popover: 240 10% 6%;\n  --popover-foreground: 0 0% 98%;\n\n  /* Brand */\n  --primary: 78 100% 55%;            /* neon-lime */\n  --primary-foreground: 240 10% 6%;\n\n  --secondary: 240 6% 14%;\n  --secondary-foreground: 0 0% 98%;\n\n  --muted: 240 6% 14%;\n  --muted-foreground: 240 5% 70%;\n\n  --accent: 24 100% 58%;             /* neon-orange */\n  --accent-foreground: 240 10% 6%;\n\n  --destructive: 0 84% 60%;\n  --destructive-foreground: 0 0% 98%;\n\n  --border: 240 6% 18%;\n  --input: 240 6% 18%;\n  --ring: 78 100% 55%;\n\n  /* Extra semantic */\n  --success: 152 72% 45%;\n  --warning: 42 96% 55%;\n  --info: 198 92% 55%;\n\n  --radius: 1rem;\n}\n"
    },
    "palette_hex": {
      "ink_0": "#07070A",
      "ink_1": "#0B0B10",
      "surface_1": "#11111A",
      "surface_2": "#151524",
      "stroke": "#24243A",
      "text": "#F5F6FA",
      "text_muted": "#A7A9B8",
      "lime": "#D7FF2F",
      "orange": "#FF5A1F",
      "aqua": "#2EE9C6",
      "success": "#2FE38C",
      "danger": "#FF3B5C"
    },
    "usage_priority": [
      "Background sempre sólido (ink).",
      "Cards/surfaces sólidos (surface_1/2).",
      "Gradiente apenas como overlay decorativo em hero (<=20% viewport).",
      "Lime para CTA primário e estados ativos.",
      "Orange para highlights (promo, ‘novo’, urgência) e micro-acento.",
      "Aqua para estados informativos e detalhes de motion (linhas, glows)."
    ],
    "allowed_gradients": {
      "hero_overlay_only": [
        "radial-gradient(600px circle at 20% 10%, rgba(215,255,47,0.18), transparent 55%)",
        "radial-gradient(520px circle at 80% 20%, rgba(255,90,31,0.14), transparent 60%)"
      ],
      "note": "Sem gradiente em áreas de leitura. Sem gradiente em botões pequenos."
    },
    "texture": {
      "noise_overlay_css": ".noise {\n  pointer-events: none;\n  position: absolute;\n  inset: 0;\n  background-image: url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"160\" height=\"160\"><filter id=\"n\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.8\" numOctaves=\"3\" stitchTiles=\"stitch\"/></filter><rect width=\"160\" height=\"160\" filter=\"url(%23n)\" opacity=\"0.18\"/></svg>');\n  mix-blend-mode: overlay;\n  opacity: 0.35;\n}\n",
      "rule": "Aplicar noise apenas em backgrounds/hero, nunca em cards com texto longo."
    }
  },

  "layout_and_grid": {
    "container": "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8",
    "page_sections_spacing": "py-14 sm:py-18 lg:py-24",
    "grid_rules": [
      "Mobile-first: 1 coluna; sm: 2; lg: 3–4 para catálogo.",
      "Hero: bento assimétrico (2 colunas no mobile com stacking inteligente; 12-col no desktop).",
      "Evitar blocos centralizados longos; usar alinhamento à esquerda e colunas com respiro.",
      "Usar 2–3x mais espaçamento do que o ‘normal’: gap-6/8, p-5/6/8."
    ],
    "bento_hero_skeleton": {
      "desktop": "12-col grid: esquerda (col-span-5) copy + CTAs; direita (col-span-7) collage de previews (3 cards empilhados + 1 card largo).",
      "mobile": "copy primeiro; abaixo um preview principal (16:9) + 2 cards menores (9:16 e 1:1)."
    }
  },

  "components": {
    "component_path": {
      "shadcn_primary": "/app/frontend/src/components/ui/",
      "use_components": [
        "button.jsx",
        "card.jsx",
        "badge.jsx",
        "tabs.jsx",
        "dialog.jsx",
        "sheet.jsx",
        "drawer.jsx",
        "navigation-menu.jsx",
        "dropdown-menu.jsx",
        "select.jsx",
        "command.jsx (busca com cmdk)",
        "input.jsx",
        "textarea.jsx",
        "slider.jsx (timeline/scene scrub)",
        "scroll-area.jsx",
        "tooltip.jsx",
        "accordion.jsx (FAQ)",
        "carousel.jsx (trending rail)",
        "pagination.jsx",
        "table.jsx (admin/sales)",
        "sonner.jsx (toasts)"
      ]
    },
    "buttons": {
      "style": "Iconic / Action-First + Premium",
      "tokens": {
        "radius": "rounded-xl",
        "primary": "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-[0_10px_30px_rgba(215,255,47,0.12)]",
        "secondary": "bg-[hsl(var(--secondary))] text-foreground border border-border",
        "ghost": "bg-transparent hover:bg-white/5 text-foreground"
      },
      "micro_interactions": [
        "Hover: translateY(-1px) + brilho leve (shadow) — sem transition: all.",
        "Press: scale(0.98).",
        "Focus: ring-2 ring-[hsl(var(--ring))] ring-offset-2 ring-offset-[hsl(var(--background))]."
      ],
      "data_testid_examples": [
        "data-testid=\"hero-primary-cta-button\"",
        "data-testid=\"template-add-to-cart-button\"",
        "data-testid=\"pricing-select-plan-button\""
      ]
    },
    "cards": {
      "template_card": {
        "layout": "thumbnail/preview area + title + meta + price + quick actions",
        "hover": "hover-to-play preview + reveal quick actions (Adicionar, Ver detalhes)",
        "classes": "group rounded-2xl bg-[hsl(var(--card))] border border-border overflow-hidden"
      },
      "glass_feature_card": {
        "usage": "apenas em hero/teasers",
        "classes": "rounded-3xl bg-white/5 backdrop-blur-md border border-white/10"
      }
    },
    "navigation": {
      "top_nav": "NavigationMenu + Command (busca) + Badge para promo",
      "mobile": "Sheet (menu) + Command trigger",
      "sticky_behavior": "navbar sticky top-0 com blur leve e borda inferior; encolhe no scroll (framer-motion)."
    },
    "forms": {
      "rules": [
        "Inputs com fundo sólido (surface) e borda sutil.",
        "Mensagens de erro sempre visíveis e com data-testid (ex: data-testid=\"sign-in-error-text\")."
      ]
    }
  },

  "motion_and_microinteractions": {
    "libraries": {
      "required": [
        "framer-motion (já previsto)",
        "sonner (já no shadcn)",
        "optional: lenis (smooth scroll)"
      ],
      "install_optional": {
        "lenis": "npm i lenis"
      }
    },
    "motion_tokens": {
      "duration_fast": 0.18,
      "duration_base": 0.28,
      "ease_out": "cubic-bezier(0.16, 1, 0.3, 1)",
      "ease_elastic": "cubic-bezier(.34, 1.56, .64, 1)",
      "hover_lift": "translateY(-2px)",
      "press_scale": 0.98
    },
    "principles": [
      "Tudo que é clicável tem feedback (hover/focus/press).",
      "Animações em loop apenas em áreas de marketing (hero/teasers), nunca em checkout/admin.",
      "Respeitar prefers-reduced-motion: reduzir loops e parallax."
    ],
    "dopamine_patterns": [
      "Marquee duplo (direções opostas) com pause on hover.",
      "Counters animados (ex: downloads hoje, criadores ativos).",
      "Cursor custom opcional apenas no desktop (círculo com label ‘Prévia’ ao hover em cards).",
      "Hover-to-play em cards com preview CSS/Framer (sem carregar vídeo por padrão)."
    ]
  },

  "template_preview_system": {
    "goal": "Pré-visualizações ‘code-built’ (CSS/Framer Motion) que parecem motion SaaS narrativo, com personalização ao vivo (texto + cor).",
    "architecture": {
      "components": [
        "<MotionTemplatePreview /> (wrapper com AspectRatio + overlay + controls)",
        "<SceneTimeline /> (Slider + markers Hook/Problema/Solução/Features/CTA)",
        "<PersonalizePanel /> (Sheet/Drawer no mobile) com inputs",
        "<MockupDevice /> (Phone/Laptop/Browser frame em CSS)",
        "<KineticHeadline /> (word-by-word reveal)",
        "<FloatingCards /> (UI cards orbitando com blur/shadow)"
      ],
      "state": "useState para headline/subheadline/brandColor + sceneIndex; prop drilling simples ou context local por página.",
      "performance": [
        "Preferir animações CSS/Framer com shapes simples.",
        "Evitar vídeos autoplay no grid; usar poster + play on hover/focus.",
        "Usar requestAnimationFrame apenas se necessário (ex: cursor magnet)."
      ]
    },
    "scene_narrative": [
      "0 Hook: headline grande + glitch suave (opacity jitter) + mockup entrando",
      "1 Problema: cards ‘caindo’/stack + texto ‘Você perde tempo editando do zero’",
      "2 Solução: highlight lime + UI se organiza em grid perfeito",
      "3 Features: 3 bullets animados (stagger) + mini charts",
      "4 CTA: botão grande + badge ‘Pronto pra Reels/Ads/SaaS’"
    ],
    "personalization_fields": [
      {"key": "headline", "label": "Título", "component": "Input", "data_testid": "template-personalize-headline-input"},
      {"key": "subheadline", "label": "Subtítulo", "component": "Textarea", "data_testid": "template-personalize-subheadline-textarea"},
      {"key": "brandColor", "label": "Cor da marca", "component": "Input(type=color) + presets", "data_testid": "template-personalize-brand-color-input"},
      {"key": "aspect", "label": "Formato", "component": "Tabs", "data_testid": "template-aspect-tabs"}
    ],
    "tailwind_scaffold_snippets": {
      "mockup_browser": "relative rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.55)]",
      "mockup_topbar": "flex items-center gap-2 px-4 py-3 border-b border-white/10",
      "dot": "h-2.5 w-2.5 rounded-full bg-white/20",
      "floating_card": "rounded-2xl bg-[hsl(var(--card))] border border-border shadow-[0_20px_60px_rgba(0,0,0,0.45)]"
    },
    "unique_variants": [
      "Variant A (SaaS Clean): grid + charts + lime accents",
      "Variant B (Creator Bold): tipografia gigante + strokes + orange accents",
      "Variant C (Minimal Premium): quase monocromático + 1 acento aqua",
      "Variant D (E-commerce): cards de produto + preço + CTA pulsando"
    ]
  },

  "page_blueprints": {
    "home": {
      "sections": [
        "Hero bento com collage de previews + CTA (Explorar / Assinar)",
        "Marquee duplo: categorias + benefícios (ex: ‘Reels’, ‘Ads’, ‘SaaS’, ‘YouTube’, ‘9:16’, ‘1:1’)",
        "Trends rail (Carousel): ‘Em alta hoje’ com hover-to-play",
        "Como funciona (3 passos) com cards",
        "Teaser de preços (mensal/anual) + comparativo",
        "CTA Criador: ‘Venda seus templates’ + taxa 70%",
        "Depoimentos + stats",
        "FAQ (Accordion)"
      ]
    },
    "explorar": {
      "layout": [
        "Header com busca (Command) + filtros (Select/Dropdown) + chips (Badge)",
        "Grid de cards com skeleton loading",
        "Pagination"
      ],
      "filters": ["categoria", "tipo", "formato", "duração", "software", "ordenar"]
    },
    "template_slug": {
      "layout": [
        "Topo: título + badges + preço + ações",
        "Área principal: preview player (AspectRatio) + timeline (Slider)",
        "Lateral: PersonalizePanel (Sheet no mobile) + includes + licença",
        "Abaixo: cenas (Tabs) + templates relacionados"
      ]
    },
    "precos": {
      "components": ["Tabs (Mensal/Anual)", "Cards de plano", "Tabela comparativa"],
      "copy_notes": "Deixar claro: downloads ilimitados (assinatura) vs compra avulsa; licença por projeto."
    },
    "roteiro_ia": {
      "layout": [
        "Editor: prompt + parâmetros (tom, duração, plataforma)",
        "Streaming output (ScrollArea) + botões copiar/salvar",
        "Histórico (Drawer no mobile)"
      ],
      "motion": "cursor/typing indicator sutil; sem loops agressivos."
    },
    "criador": {
      "layout": [
        "Dashboard: vendas, ganhos, status de aprovação (cards)",
        "Form de submissão (uploads) + checklist",
        "Tabela de itens"
      ]
    },
    "admin": {
      "layout": ["Queue de aprovação", "Tabela de produtos", "Usuários/roles"],
      "tone": "mais sóbrio, menos motion."
    }
  },

  "copy_voice_ptbr": {
    "tone": "direto, confiante, premium, com energia",
    "hero_examples": {
      "headline": "Templates de Motion narrativo que vendem sua ideia em 15s.",
      "subheadline": "Escolha um template, personalize o texto e a cor da sua marca e exporte um vídeo pronto para Reels, Ads e SaaS demos.",
      "primary_cta": "Explorar templates",
      "secondary_cta": "Assinar ilimitado"
    },
    "badges": ["Novo", "Em alta", "Inclui mockups", "9:16", "1:1", "16:9", "AutoAE", "Premiere", "After Effects"],
    "pricing_microcopy": [
      "Cancele quando quiser.",
      "Licença clara por projeto.",
      "Acesso a ferramentas premium incluso nos planos Pro."
    ]
  },

  "accessibility": {
    "rules": [
      "Contraste AA: texto principal sempre #F5F6FA em ink/surface.",
      "Focus visível em todos os elementos interativos.",
      "prefers-reduced-motion: reduzir parallax, desativar loops e hover-to-play automático.",
      "Teclado: cards de template devem ser focáveis (button/link) e disparar preview no focus."
    ]
  },

  "testing_and_data_testid": {
    "global_rule": "Todo elemento interativo e toda informação crítica deve ter data-testid (kebab-case).",
    "examples": [
      "data-testid=\"global-search-button\"",
      "data-testid=\"explore-filters-sort-select\"",
      "data-testid=\"template-card-quick-preview-button\"",
      "data-testid=\"cart-checkout-button\"",
      "data-testid=\"ai-script-generate-button\"",
      "data-testid=\"creator-submit-template-button\"",
      "data-testid=\"admin-approve-item-button\""
    ]
  },

  "images": {
    "image_urls": [
      {
        "category": "background_texture",
        "description": "Textura escura abstrata para hero/sections (usar com opacity baixa + blur).",
        "url": "https://images.pexels.com/photos/2425232/pexels-photo-2425232.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
      },
      {
        "category": "noise_texture",
        "description": "Textura granular (asfalto) para overlays discretos em seções de marketing.",
        "url": "https://images.pexels.com/photos/17024747/pexels-photo-17024747.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
      },
      {
        "category": "accent_blob_lime",
        "description": "Blob/energia lime para overlay radial no hero (usar como imagem opcional ou referência).",
        "url": "https://images.unsplash.com/photo-1631781497959-0449bbec9b51?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85"
      },
      {
        "category": "accent_orange_motion",
        "description": "Luz/ink swirl laranja para seção de promo/lançamentos (overlay leve).",
        "url": "https://images.unsplash.com/photo-1530982011887-3cc11cc85693?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85"
      }
    ]
  },

  "clerk_theming_notes": {
    "goal": "Manter Clerk intacto, mas coerente com dark premium.",
    "notes": [
      "Preferir Clerk dark theme.",
      "Envolver páginas auth com background ink + noise overlay.",
      "Garantir contraste e foco visível; não sobrescrever estilos internos agressivamente."
    ]
  },

  "instructions_to_main_agent": [
    "Aplicar .dark no root do app por padrão (marketplace criativo).",
    "Atualizar tokens em /app/frontend/src/index.css conforme bloco css acima.",
    "Remover/ignorar estilos default do CRA em App.css (App-header centralizado etc).",
    "Implementar Home com hero bento + collage de previews code-built (Framer Motion) e marquee duplo.",
    "Implementar TemplateCard com hover-to-play (preview CSS/Framer) e fallback para poster estático.",
    "Implementar /template/:slug com preview player + timeline (Slider) + PersonalizePanel (Sheet/Drawer).",
    "Garantir data-testid em: CTAs, filtros, cards, inputs, mensagens de erro, preços, botões de checkout.",
    "Usar sonner para toasts (sucesso ao adicionar ao carrinho, erro de download, etc).",
    "Evitar gradientes fora do hero overlay (<=20% viewport)."
  ]
}

<General UI UX Design Guidelines>  
    - You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms
    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text
   - NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json

 **GRADIENT RESTRICTION RULE**
NEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc
NEVER use dark gradients for logo, testimonial, footer etc
NEVER let gradients cover more than 20% of the viewport.
NEVER apply gradients to text-heavy content or reading areas.
NEVER use gradients on small UI elements (<100px width).
NEVER stack multiple gradient layers in the same viewport.

**ENFORCEMENT RULE:**
    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors

**How and where to use:**
   • Section backgrounds (not content backgrounds)
   • Hero section header content. Eg: dark to light to dark color
   • Decorative overlays and accent elements only
   • Hero section with 2-3 mild color
   • Gradients creation can be done for any angle say horizontal, vertical or diagonal

- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc**

</Font Guidelines>

- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. 
   
- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.

- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.
   
- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly
    Eg: - if it implies playful/energetic, choose a colorful scheme
           - if it implies monochrome/minimal, choose a black–white/neutral scheme

**Component Reuse:**
	- Prioritize using pre-existing components from src/components/ui when applicable
	- Create new components that match the style and conventions of existing components when needed
	- Examine existing components to understand the project's component patterns before creating new ones

**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component

**Best Practices:**
	- Use Shadcn/UI as the primary component library for consistency and accessibility
	- Import path: ./components/[component-name]

**Export Conventions:**
	- Components MUST use named exports (export const ComponentName = ...)
	- Pages MUST use default exports (export default function PageName() {...})

**Toasts:**
  - Use `sonner` for toasts"
  - Sonner component are located in `/app/src/components/ui/sonner.tsx`

Use 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals.
</General UI UX Design Guidelines>
