import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useInView, animate } from "framer-motion";
import Marquee from "react-fast-marquee";
import { ArrowRight, Check, Layers, MonitorSmartphone, MousePointerClick, Play, Sparkles, Type, Wand2, Zap } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import MotionPreview from "@/components/motion/MotionPreview";
import ProductCard, { CardSkeleton } from "@/components/ProductCard";
import { brl, http } from "@/lib/api";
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

const CHIPS = ["SaaS Motion", "Reels 9:16", "Mockups", "Texto imersivo", "Kinetic Type", "Anúncios UGC", "Logo Reveal", "YouTube", "E-commerce", "Infográficos", "Fintech", "After Effects", "Premiere Pro", "4K"];

const FAQ = [
  ["Os templates são editáveis?", "Sim. Cada template vem com storyboard editável, roteiro, paleta, guia e placeholders REPLACE_* para trocar as telas dos mockups pelas suas referências. Templates de criadores incluem também os arquivos de projeto enviados por eles."],
  ["Qual a diferença entre assinatura e compra avulsa?", "A assinatura Ilimitada libera downloads de todos os templates, packs e plugins enquanto estiver ativa. A compra avulsa libera o item para sempre na sua Biblioteca."],
  ["Posso usar em projetos de clientes?", "Sim, a licença permite uso comercial nos seus projetos e de clientes. Só não é permitido revender os arquivos."],
  ["Como funciona o Roteiro com IA?", "Você descreve o vídeo e escolhe ChatGPT, Gemini ou Claude. A IA escreve cenas com texto na tela, narração e direção de motion — e você aplica o título direto na prévia do template."],
  ["Sou motion designer. Posso vender aqui?", "Pode! Solicite acesso de criador, envie seus templates e, após aprovação, receba 70% de cada venda."],
];

const HERO_PREVIEWS = {
  main: { variant: "saas", mockup: "dashboard", palette: { bg: "#0B0B10", surface: "#151524", accent: "#D7FF2F", accent2: "#2EE9C6", text: "#F5F6FA" },
    scenes: [{ kind: "hook", label: "Gancho", title: "Seu vídeo vende em 15s", text: "Motion narrativo pronto." },
      { kind: "problem", label: "Problema", title: "Editar do zero cansa", text: "Horas perdidas." },
      { kind: "solution", label: "Solução", title: "Escolha. Personalize. Exporte.", text: "Em minutos." },
      { kind: "features", label: "Benefícios", title: "Mockups • Texto • 4K", text: "" },
      { kind: "cta", label: "CTA", title: "Comece agora", text: "mercadomotion.ai" }] },
  phone: { variant: "bold", mockup: "phone", palette: { bg: "#0E0A08", surface: "#1C1410", accent: "#FF5A1F", accent2: "#FFC93C", text: "#FFF7F0" },
    scenes: [{ kind: "hook", label: "Gancho", title: "App novo no ar", text: "" }, { kind: "solution", label: "Solução", title: "Tudo num toque", text: "" }, { kind: "cta", label: "CTA", title: "Baixe grátis", text: "Baixe grátis" }] },
  social: { variant: "bold", mockup: "social", palette: { bg: "#061113", surface: "#0E1F22", accent: "#2EE9C6", accent2: "#D7FF2F", text: "#EFFFFB" },
    scenes: [{ kind: "hook", label: "Reels", title: "PARE de rolar agora", text: "" }, { kind: "solution", label: "Gancho", title: "O segredo é o gancho", text: "" }] },
};

export default function Home() {
  const [trending, setTrending] = useState(null);
  const [packs, setPacks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [plans, setPlans] = useState([]);

  useEffect(() => {
    http.get("/products", { params: { type: "template", featured: true, limit: 8 } }).then(({ data }) => setTrending(data.items)).catch(() => setTrending([]));
    http.get("/products", { params: { type: "pack", limit: 4 } }).then(({ data }) => setPacks(data.items)).catch(() => {});
    http.get("/catalog/meta").then(({ data }) => setMeta(data)).catch(() => {});
    http.get("/payments/plans").then(({ data }) => setPlans(data.plans)).catch(() => {});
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
              <span className="text-[#A7A9B8]">Novos templates toda semana</span>
              <span className="font-mono text-[#D7FF2F]">v2026</span>
            </motion.div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.02]" data-testid="hero-title">
              {["Motion", "narrativo", "que", "vende", "sua", "ideia", "em"].map((w, i) => (
                <motion.span key={i} className="inline-block mr-[0.25em]" initial={{ opacity: 0, y: 40, rotate: 3 }} animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ delay: 0.1 + i * 0.06, duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}>{w}</motion.span>
              ))}
              <motion.span className="inline-block px-2 rounded-xl bg-[#D7FF2F] text-[#0B0B10]" initial={{ scale: 0, rotate: -8 }} animate={{ scale: 1, rotate: -2 }}
                transition={{ delay: 0.6, duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}>15s.</motion.span>
            </h1>
            <p className="text-base md:text-lg text-[#A7A9B8] leading-relaxed max-w-lg">
              Templates editáveis no estilo SaaS motion com mockups, texto imersivo e roteiro. Escolha, personalize ao vivo com seu texto e sua cor e exporte para Reels, Ads e demos.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/explorar" data-testid="hero-primary-cta-button" className="btn-lift inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold glow-lime">
                Explorar templates <ArrowRight size={18} />
              </Link>
              <Link to="/precos" data-testid="hero-secondary-cta-button" className="btn-lift inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-[#151524] border border-[#24243A] font-semibold hover:border-[#D7FF2F]/50">
                <Zap size={18} className="text-[#D7FF2F]" /> Assinar ilimitado
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 max-w-md">
              {[[meta?.total_items || 36, "+", "itens no catálogo"], [5, "", "cenas por narrativa"], [3, "", "IAs de roteiro"]].map(([n, s, l]) => (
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
                  <MotionPreview preview={HERO_PREVIEWS.main} aspect="16:9" testId="hero-preview-main" />
                </div>
              </motion.div>
              <motion.div className="hidden sm:block col-span-2 row-span-2" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
                <div className="rounded-3xl p-2 bg-[#11111A] border border-[#24243A]">
                  <MotionPreview preview={HERO_PREVIEWS.social} aspect="9:16" testId="hero-preview-social" />
                </div>
              </motion.div>
              <motion.div className="col-span-3 sm:col-span-2" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8 }}>
                <div className="rounded-3xl p-2 bg-[#11111A] border border-[#24243A]">
                  <MotionPreview preview={HERO_PREVIEWS.phone} aspect="1:1" compact testId="hero-preview-phone" />
                </div>
              </motion.div>
              <motion.div className="col-span-3 sm:col-span-2 rounded-3xl p-5 bg-[#D7FF2F] text-[#0B0B10] flex flex-col justify-between"
                initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.65, ease: [0.34, 1.56, 0.64, 1], duration: 0.7 }}>
                <Wand2 size={22} />
                <div>
                  <div className="font-display font-bold text-lg leading-tight">Personalize ao vivo</div>
                  <div className="text-xs mt-1 opacity-70">Texto, cor e sua referência no mockup</div>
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

      {/* HOW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#2EE9C6]">Como funciona</span>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mt-2 mb-10 max-w-2xl">Do briefing ao vídeo narrativo em 3 passos.</h2>
        <div className="grid md:grid-cols-3 gap-5">
          {[[MousePointerClick, "Escolha a narrativa", "Templates com arco Gancho → Problema → Solução → Benefícios → CTA, para qualquer tipo de vídeo."],
            [Type, "Personalize ao vivo", "Digite seu título, escolha a cor da marca e coloque seu print no mockup — a prévia responde na hora."],
            [Sparkles, "Roteiro com IA + download", "Gere o roteiro com ChatGPT, Gemini ou Claude e baixe o kit editável para After Effects e Premiere."]].map(([Icon, t, d], i) => (
            <motion.div key={t} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="relative rounded-3xl p-7 bg-[#11111A] border border-[#24243A] overflow-hidden group hover:border-[#2EE9C6]/50 transition-colors">
              <span className="absolute -right-2 -top-6 font-display text-[120px] font-bold text-white/[0.04]">{i + 1}</span>
              <div className="h-12 w-12 rounded-2xl grid place-items-center bg-[#151524] border border-[#24243A] group-hover:bg-[#2EE9C6] group-hover:text-[#0B0B10] transition-colors"><Icon size={22} /></div>
              <h3 className="text-xl font-semibold mt-6">{t}</h3>
              <p className="text-sm text-[#A7A9B8] mt-2 leading-relaxed">{d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* PACKS */}
      {packs.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-end justify-between mb-8">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#D7FF2F]">Packs</span>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mt-2">Leve o pack. Economize até 70%.</h2>
            </div>
            <Link to="/packs" className="text-sm text-[#D7FF2F] hover:underline inline-flex items-center gap-1" data-testid="home-packs-link">Todos os packs <ArrowRight size={16} /></Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">{packs.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>
        </section>
      )}

      {/* PRICING TEASER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="relative rounded-[2rem] overflow-hidden border border-[#24243A] bg-[#11111A] p-8 sm:p-12 grid lg:grid-cols-2 gap-10 items-center">
          <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full" style={{ background: "radial-gradient(circle, rgba(215,255,47,0.18), transparent 65%)" }} />
          <div className="relative">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#D7FF2F]">Ilimitado</span>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight mt-3">Baixe tudo. Sem limite.</h2>
            <p className="text-[#A7A9B8] mt-4 max-w-md">Todos os templates, packs e plugins liberados enquanto sua assinatura estiver ativa. Roteiros com IA ilimitados.</p>
            <ul className="mt-6 space-y-2">
              {["Downloads ilimitados", "Novos templates toda semana", "Roteiro IA sem limite", "Licença comercial"].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm"><Check size={16} className="text-[#D7FF2F]" /> {f}</li>
              ))}
            </ul>
          </div>
          <div className="relative grid sm:grid-cols-2 gap-4">
            {plans.map((p) => (
              <Link key={p.lookup_key} to="/precos" data-testid={`home-plan-${p.lookup_key}`}
                className={`btn-lift rounded-2xl p-6 border ${p.badge ? "bg-[#D7FF2F] text-[#0B0B10] border-transparent" : "bg-[#151524] border-[#24243A]"}`}>
                <div className="text-sm font-semibold">{p.name}</div>
                <div className="font-display text-4xl font-bold mt-3">{brl(p.per_month)}<span className="text-sm font-medium opacity-70">/mês</span></div>
                <div className="text-xs mt-2 opacity-70">{p.interval === "year" ? `${brl(p.amount)} por ano` : "Cancele quando quiser"}</div>
                {p.badge && <div className="mt-4 inline-block text-xs font-mono px-2 py-1 rounded-md bg-[#0B0B10] text-[#D7FF2F]">{p.badge}</div>}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CREATOR CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid md:grid-cols-2 gap-5">
          <div className="rounded-3xl p-8 sm:p-10 bg-[#FF5A1F] text-[#0B0B10] relative overflow-hidden">
            <Layers size={120} className="absolute -right-6 -bottom-6 opacity-20" />
            <h3 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Venda seus templates.<br />Fique com 70%.</h3>
            <p className="mt-3 max-w-sm text-sm font-medium opacity-80">Publique seus templates de motion no marketplace, alcance editores do Brasil todo e receba por cada venda.</p>
            <Link to="/criador" data-testid="home-creator-cta-button" className="btn-lift mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#0B0B10] text-white font-semibold">Quero ser criador <ArrowRight size={16} /></Link>
          </div>
          <div className="rounded-3xl p-8 sm:p-10 bg-[#11111A] border border-[#24243A] relative overflow-hidden">
            <MonitorSmartphone size={120} className="absolute -right-6 -bottom-6 text-white/5" />
            <h3 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Roteiro com IA.<br /><span className="text-[#2EE9C6]">ChatGPT, Gemini, Claude.</span></h3>
            <p className="mt-3 max-w-sm text-sm text-[#A7A9B8]">Descreva seu vídeo e receba cenas com texto na tela, narração e direção de motion em segundos.</p>
            <Link to="/roteiro-ia" data-testid="home-ai-cta-button" className="btn-lift mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#2EE9C6] text-[#0B0B10] font-semibold"><Sparkles size={16} /> Gerar roteiro grátis</Link>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid md:grid-cols-3 gap-5">
          {[["Fiz o vídeo de lançamento do nosso SaaS em uma tarde. O cliente achou que era uma agência.", "Marina C.", "Motion designer freelancer"],
            ["Os ganchos de Reels mudaram o retenção dos nossos anúncios. A prévia ao vivo economiza muito tempo.", "Rafael T.", "Social media • Agência Pulso"],
            ["O roteiro com IA já sai no formato de cenas. É só colar e animar.", "Juliana M.", "Editora de vídeo"]].map(([q, n, r], i) => (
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
          <Link to="/explorar" data-testid="home-final-cta-button" className="btn-lift mt-8 inline-flex items-center gap-2 h-12 px-7 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold glow-lime"><Play size={18} /> Ver templates ao vivo</Link>
        </div>
      </section>
    </div>
  );
}
