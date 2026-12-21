import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useInView, animate } from "framer-motion";
import Marquee from "react-fast-marquee";
import { ArrowRight, Check, Download, Layers, MonitorSmartphone, MousePointerClick, Play, Sparkles, Wand2, Zap } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import MotionPreview from "@/components/motion/MotionPreview";
import ProductCard, { CardSkeleton } from "@/components/ProductCard";
import { http, TYPE_ROUTES } from "@/lib/api";
import { useRef } from "react";

function Counter({ to, suffix = "", prefix = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 1.6, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, to]);
  return <span ref={ref}>{prefix}{v.toLocaleString("pt-BR")}{suffix}</span>;
}

const CHIPS = ["Vídeos de 15s", "Reels 9:16", "Mockups", "Motion de texto", "Legendas karaokê", "Gráficos animados", "Contadores", "Anúncios", "Logo Reveal", "E-commerce", "SaaS", "MP4 1080p", "Mercado Prompt"];
const TYPE_COPY = {
  template: ["Templates narrativos", "Histórias que vendem em 5 cenas"],
  text: ["Motion de texto", "Tipografia cinética, frases e legendas"],
  data: ["Números e gráficos", "Contadores, KPIs e charts que animam"],
  mockup: ["Mockups", "Sua marca em celular, notebook, monitor e outdoor"],
};

const FAQ = [
  ["Como funciona o pagamento?", "Você edita de graça no Mercado Estúdio e só paga quando for baixar o vídeo. O preço aparece na hora do download, junto com a opção de assinar."],
  ["Depois de pagar, posso editar de novo?", "Sim. O modelo fica liberado para sempre em Meus vídeos: edite e baixe quantas vezes quiser."],
  ["Em que formato sai o vídeo?", "MP4 de 15 segundos em 1080p, nos formatos 9:16, 1:1 ou 16:9. Em navegadores que não gravam MP4 (como o Firefox), o arquivo sai em WebM."],
  ["O que é o Mercado Prompt?", "É a IA da mercadomotion para assinantes: transforma o seu briefing em um prompt com o texto das 5 cenas, as cores e os modelos recomendados, e envia direto para o Estúdio."],
  ["Posso usar em projetos de clientes?", "Sim, a licença permite uso comercial nos seus projetos e de clientes."],
  ["Sou criador. Posso vender aqui?", "Pode! Solicite acesso de criador, envie seus modelos e, após aprovação, receba 70% de cada venda."],
];

const HERO_PREVIEWS = {
  main: { variant: "saas", mockup: "dashboard", palette: { bg: "#0B0B10", surface: "#151524", accent: "#D7FF2F", accent2: "#2EE9C6", text: "#F5F6FA" },
    scenes: [{ kind: "hook", label: "Gancho", title: "Seu vídeo vende em 15s", text: "Motion narrativo pronto." },
      { kind: "problem", label: "Problema", title: "Editar do zero cansa", text: "Horas perdidas." },
      { kind: "solution", label: "Solução", title: "Escolha. Personalize. Exporte.", text: "Em minutos." },
      { kind: "features", label: "Benefícios", title: "Mockups • Texto • Gráficos", text: "" },
      { kind: "cta", label: "CTA", title: "Comece agora", text: "mercadomotion.ai" }] },
  phone: { device: "phone", angle: "tilt", mockup: "device", palette: { bg: "#0E0A08", surface: "#1C1410", accent: "#FF5A1F", accent2: "#FFC93C", text: "#FFF7F0" },
    scenes: [{ title: "Sua marca na tela", text: "" }, { title: "Mockup com seu app", text: "" }, { title: "Baixe em MP4", text: "" }] },
  social: { style: "captions", mockup: "type", palette: { bg: "#061113", surface: "#0E1F22", accent: "#2EE9C6", accent2: "#D7FF2F", text: "#EFFFFB" },
    scenes: [{ title: "Pare de rolar agora", text: "" }, { title: "O segredo é a legenda", text: "" }, { title: "Edite em 15 segundos", text: "" }] },
};

export default function Home() {
  const [trending, setTrending] = useState(null);
  const [byType, setByType] = useState({ template: [], text: [], data: [], mockup: [] });
  const [meta, setMeta] = useState(null);

  useEffect(() => {
    http.get("/products", { params: { featured: true, limit: 8 } }).then(({ data }) => setTrending(data.items)).catch(() => setTrending([]));
    ["template", "text", "data", "mockup"].forEach((t) => http.get("/products", { params: { type: t, limit: 4, sort: t === "template" ? "popular" : "featured" } })
      .then(({ data }) => setByType((b) => ({ ...b, [t]: data.items }))).catch(() => {}));
    http.get("/catalog/meta").then(({ data }) => setMeta(data)).catch(() => {});
  }, []);

  return (
    <div data-testid="home-page">
      {/* HERO */}
      <section className="relative overflow-hidden noise">
        <div className="absolute inset-0 grid-lines opacity-60" />
        <div className="absolute inset-x-0 top-0 h-[70vh] pointer-events-none"
          style={{ background: "radial-gradient(600px circle at 18% 12%, rgba(215,255,47,0.16), transparent 55%), radial-gradient(520px circle at 82% 18%, rgba(255,90,31,0.12), transparent 60%)" }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-7">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#11111A] border border-[#24243A] text-xs">
              <span className="h-2 w-2 rounded-full bg-[#2FE38C] animate-pulse" />
              <span className="text-[#A7A9B8]">Novos modelos toda semana</span>
              <span className="font-mono text-[#D7FF2F]">v2026</span>
            </motion.div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.02]" data-testid="hero-title">
              {["Vídeos", "prontos", "para", "editar", "e", "baixar", "em"].map((w, i) => (
                <motion.span key={i} className="inline-block mr-[0.25em]" initial={{ opacity: 0, y: 40, rotate: 3 }} animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ delay: 0.1 + i * 0.06, duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}>{w}</motion.span>
              ))}
              <motion.span className="inline-block px-2 rounded-xl bg-[#D7FF2F] text-[#0B0B10]" initial={{ scale: 0, rotate: -8 }} animate={{ scale: 1, rotate: -2 }}
                transition={{ delay: 0.6, duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}>15s.</motion.span>
            </h1>
            <p className="text-base md:text-lg text-[#A7A9B8] leading-relaxed max-w-lg">
              Templates narrativos, motion de texto, gráficos e mockups com a sua marca. Edite no Mercado Estúdio e baixe o MP4 para Reels, TikTok, Shorts e anúncios.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/explorar" data-testid="hero-primary-cta-button" className="btn-lift inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold glow-lime">
                Explorar modelos <ArrowRight size={18} />
              </Link>
              <Link to="/mercado-prompt" data-testid="hero-secondary-cta-button" className="btn-lift inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-[#151524] border border-[#24243A] font-semibold hover:border-[#D7FF2F]/50">
                <Sparkles size={18} className="text-[#2EE9C6]" /> Mercado Prompt
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 max-w-md">
              {[[meta?.total_items || 58, "+", "modelos"], [15, "s", "por vídeo"], [4, "", "IAs no Mercado Prompt"]].map(([n, s, l]) => (
                <div key={l}>
                  <div className="font-display text-3xl font-bold"><Counter to={n} suffix={s} /></div>
                  <div className="text-xs text-[#A7A9B8] mt-1">{l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-7 relative">
            <div className="grid grid-cols-6 gap-4">
              <motion.div className="col-span-6 sm:col-span-4" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
                <div className="rounded-3xl p-2 bg-[#11111A] border border-[#24243A] shadow-[0_40px_120px_rgba(0,0,0,0.6)]">
                  <MotionPreview preview={HERO_PREVIEWS.main} type="template" aspect="16:9" testId="hero-preview-main" />
                </div>
              </motion.div>
              <motion.div className="hidden sm:block col-span-2 row-span-2" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
                <div className="rounded-3xl p-2 bg-[#11111A] border border-[#24243A]">
                  <MotionPreview preview={HERO_PREVIEWS.social} type="text" aspect="9:16" testId="hero-preview-social" />
                </div>
              </motion.div>
              <motion.div className="col-span-3 sm:col-span-2" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8 }}>
                <div className="rounded-3xl p-2 bg-[#11111A] border border-[#24243A]">
                  <MotionPreview preview={HERO_PREVIEWS.phone} type="mockup" aspect="1:1" showProgress={false} testId="hero-preview-phone" />
                </div>
              </motion.div>
              <motion.div className="col-span-3 sm:col-span-2 rounded-3xl p-5 bg-[#D7FF2F] text-[#0B0B10] flex flex-col justify-between"
                initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.65, ease: [0.34, 1.56, 0.64, 1], duration: 0.7 }}>
                <Wand2 size={22} />
                <div>
                  <div className="font-display font-bold text-lg leading-tight">Edite no Estúdio</div>
                  <div className="text-xs mt-1 opacity-70">Texto, cores, formato e sua imagem</div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <section className="border-y border-[#24243A] bg-[#0B0B10] py-4 space-y-3" data-testid="home-marquee">
        <Marquee speed={40} pauseOnHover gradient={false}>
          {CHIPS.map((c) => (
            <span key={c} className="mx-3 inline-flex items-center gap-3 font-display text-2xl sm:text-3xl font-bold tracking-tight">
              {c} <Sparkles size={18} className="text-[#D7FF2F]" />
            </span>
          ))}
        </Marquee>
        <Marquee speed={30} direction="right" pauseOnHover gradient={false}>
          {[...CHIPS].reverse().map((c) => (
            <span key={c} className="mx-3 inline-flex items-center gap-3 font-display text-2xl sm:text-3xl font-bold tracking-tight text-stroke text-[#6B6D80]">
              {c} <span className="h-2 w-2 rounded-full bg-[#FF5A1F]" />
            </span>
          ))}
        </Marquee>
      </section>

      {/* TRENDING */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#FF5A1F]">Em alta hoje</span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mt-2">Passe o mouse. Veja ganhar vida.</h2>
          </div>
          <Link to="/explorar" className="hidden sm:inline-flex items-center gap-1 text-sm text-[#D7FF2F] hover:underline" data-testid="home-see-all-link">Ver todos <ArrowRight size={16} /></Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5" data-testid="home-trending-grid">
          {trending === null ? Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />) : trending.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      </section>

      {/* CATEGORIES */}
      {meta && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
          <div className="flex gap-3 overflow-x-auto scrollbar-none pb-2">
            {meta.categories.map((c) => (
              <Link key={c.name} to={`/explorar?category=${encodeURIComponent(c.name)}`} data-testid={`home-category-${c.name}`}
                className="btn-lift shrink-0 px-4 py-3 rounded-2xl bg-[#11111A] border border-[#24243A] hover:border-[#D7FF2F]/60">
                <div className="text-sm font-semibold whitespace-nowrap">{c.name}</div>
                <div className="text-xs text-[#A7A9B8] font-mono">{c.count} itens</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* TYPES */}
      {Object.entries(byType).map(([t, items], ti) => items.length > 0 && (
        <section key={t} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" data-testid={`home-type-section-${t}`}>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.2em]" style={{ color: ["#D7FF2F", "#2EE9C6", "#FFD23F", "#FF5A1F"][ti] }}>{TYPE_COPY[t][0]}</span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-2">{TYPE_COPY[t][1]}</h2>
            </div>
            <Link to={TYPE_ROUTES.find((r) => r.type === t).to} className="inline-flex items-center gap-1 text-sm text-[#D7FF2F] hover:underline" data-testid={`home-type-link-${t}`}>Ver todos <ArrowRight size={16} /></Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">{items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>
        </section>
      ))}

      {/* HOW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20" data-testid="home-how-section">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#2EE9C6]">Mercado Estúdio</span>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mt-2 max-w-2xl">Escolha, edite e baixe. Você só paga na hora de baixar.</h2>
        <div className="mt-10 grid md:grid-cols-3 gap-5">
          {[[MousePointerClick, "1. Escolha o modelo", "Assista às prévias e leia as dicas da mercadomotion para escolher o vídeo certo."],
            [Wand2, "2. Edite no Estúdio", "Troque textos, cores e formato (9:16, 1:1, 16:9). Nos mockups, coloque a sua imagem na tela."],
            [Download, "3. Baixe em MP4", "Libere o vídeo e baixe em 1080p sem marca d'água. Ele fica salvo em Meus vídeos para sempre."]].map(([Icon, t, d], i) => (
            <motion.div key={t} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="rounded-3xl p-7 bg-[#11111A] border border-[#24243A]">
              <span className="grid place-items-center h-12 w-12 rounded-2xl bg-[#151524] text-[#D7FF2F]"><Icon size={22} /></span>
              <h3 className="font-display text-xl font-bold mt-5">{t}</h3>
              <p className="text-sm text-[#A7A9B8] mt-2 leading-relaxed">{d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* PROMPT + CREATOR */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid md:grid-cols-2 gap-5">
          <div className="rounded-3xl p-8 sm:p-10 bg-[#11111A] border border-[#24243A] relative overflow-hidden">
            <MonitorSmartphone size={120} className="absolute -right-6 -bottom-6 text-white/5" />
            <h3 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Mercado Prompt.<br /><span className="text-[#2EE9C6]">Seu roteiro vira vídeo.</span></h3>
            <p className="mt-3 max-w-sm text-sm text-[#A7A9B8]">Descreva produto, objetivo e público. A IA (ChatGPT, Gemini ou Claude) cria o prompt com as 5 cenas, as cores e os modelos ideais — e manda direto para o Estúdio.</p>
            <Link to="/mercado-prompt" data-testid="home-prompt-cta-button" className="btn-lift mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#2EE9C6] text-[#0B0B10] font-semibold"><Sparkles size={16} /> Conhecer o Mercado Prompt</Link>
          </div>
          <div className="rounded-3xl p-8 sm:p-10 bg-[#FF5A1F] text-[#0B0B10] relative overflow-hidden">
            <Layers size={120} className="absolute -right-6 -bottom-6 opacity-20" />
            <h3 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Crie modelos.<br />Fique com 70%.</h3>
            <p className="mt-3 max-w-sm text-sm font-medium opacity-80">Publique templates, motions de texto, gráficos e mockups. O preço segue a tabela da mercadomotion e você recebe 70% de cada venda.</p>
            <Link to="/criador" data-testid="home-creator-cta-button" className="btn-lift mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#0B0B10] text-white font-semibold">Quero ser criador <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      {/* PLANS TEASER (no prices on the home) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="rounded-[28px] p-8 sm:p-12 border border-[#24243A] bg-[#0B0B10] relative overflow-hidden noise grid lg:grid-cols-2 gap-8 items-center">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#D7FF2F]">Assinantes</span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mt-2">Libere tudo e use a IA para editar por você.</h2>
            <p className="text-[#A7A9B8] mt-3 max-w-md">Com um plano, todos os modelos do plano saem sem marca d'água e você ganha o Mercado Prompt e a edição automática pelo roteiro.</p>
            <Link to="/precos" data-testid="home-plans-cta-button" className="btn-lift mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold"><Zap size={16} /> Ver planos</Link>
          </div>
          <ul className="grid sm:grid-cols-2 gap-3">
            {["Templates, texto e gráficos liberados", "Mockups no Premium", "Mercado Prompt com IA", "Edição automática pelo roteiro", "MP4 1080p sem marca d'água", "Cancele quando quiser"].map((f) => (
              <li key={f} className="flex items-center gap-2 rounded-2xl bg-[#11111A] border border-[#24243A] px-4 py-3 text-sm"><Check size={16} className="text-[#D7FF2F] shrink-0" /> {f}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid md:grid-cols-3 gap-5">
          {[["Fiz o vídeo de lançamento do nosso SaaS em 10 minutos. O cliente achou que era uma agência.", "Marina C.", "Motion designer freelancer"],
            ["As legendas karaokê mudaram a retenção dos nossos anúncios. Edito e baixo no mesmo lugar.", "Rafael T.", "Social media • Agência Pulso"],
            ["O Mercado Prompt já sai com as 5 cenas. É só mandar para o Estúdio e baixar.", "Juliana M.", "Criadora de conteúdo"]].map(([q, n, r], i) => (
            <motion.figure key={n} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="rounded-3xl p-7 bg-[#11111A] border border-[#24243A]">
              <blockquote className="text-base leading-relaxed">“{q}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span className="h-10 w-10 rounded-full grid place-items-center font-display font-bold bg-[#151524] text-[#D7FF2F]">{n[0]}</span>
                <span><span className="block text-sm font-semibold">{n}</span><span className="block text-xs text-[#A7A9B8]">{r}</span></span>
              </figcaption>
            </motion.figure>
          ))}
        </div>
        <p className="text-xs text-[#6B6D80] mt-4">Depoimentos ilustrativos.</p>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h2 className="text-3xl font-bold tracking-tight mb-6">Perguntas frequentes</h2>
        <Accordion type="single" collapsible className="space-y-3">
          {FAQ.map(([q, a], i) => (
            <AccordionItem key={q} value={`f${i}`} className="rounded-2xl bg-[#11111A] border border-[#24243A] px-5">
              <AccordionTrigger data-testid={`faq-trigger-${i}`} className="text-left hover:no-underline">{q}</AccordionTrigger>
              <AccordionContent className="text-[#A7A9B8] leading-relaxed">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="text-center">
          <h2 className="font-display text-4xl sm:text-6xl font-bold tracking-tight">Pronto para dar <span className="text-[#D7FF2F]">movimento</span>?</h2>
          <Link to="/explorar" data-testid="home-final-cta-button" className="btn-lift mt-8 inline-flex items-center gap-2 h-12 px-7 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold glow-lime"><Play size={18} /> Ver modelos ao vivo</Link>
        </div>
      </section>
    </div>
  );
}
