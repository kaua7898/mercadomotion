import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, ChevronRight, Clock, Lightbulb, MonitorPlay, Repeat, Sparkles, Star, Wand2, Zap } from "lucide-react";
import MotionPreview from "@/components/motion/MotionPreview";
import ProductCard from "@/components/ProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { http, TYPE_LABEL, TYPE_ROUTES } from "@/lib/api";

const TIP_META = [
  ["when", Lightbulb, "Quando usar", "#D7FF2F"],
  ["hook", Zap, "Como abrir com um bom gancho", "#FF5A1F"],
  ["format", MonitorPlay, "Melhor formato e plataforma", "#2EE9C6"],
  ["retention", Repeat, "Insight de retenção", "#FFD23F"],
];

export function Tips({ tips, compact = false }) {
  if (!tips) return null;
  return (
    <div data-testid="product-tips" className={compact ? "space-y-3" : "grid sm:grid-cols-2 gap-4"}>
      {TIP_META.map(([k, Icon, label, color]) => tips[k] && (
        <div key={k} className="rounded-2xl bg-[#11111A] border border-[#24243A] p-4" data-testid={`product-tip-${k}`}>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider" style={{ color }}><Icon size={14} /> {label}</div>
          <p className="text-sm text-[#D6D7E0] mt-2 leading-relaxed">{tips[k]}</p>
        </div>
      ))}
    </div>
  );
}

export default function ProductPage() {
  const { slug } = useParams();
  const [p, setP] = useState(null);
  const [err, setErr] = useState(false);
  const [aspect, setAspect] = useState("16:9");
  const [scene, setScene] = useState(0);

  useEffect(() => {
    setP(null); setErr(false); setScene(0);
    http.get(`/products/${slug}`).then(({ data }) => {
      setP(data);
      setAspect(data.type === "text" ? "9:16" : "16:9");
    }).catch(() => setErr(true));
  }, [slug]);

  if (err) return (
    <div className="max-w-3xl mx-auto px-4 py-24" data-testid="product-not-found">
      <h1 className="text-3xl font-bold">Modelo não encontrado</h1>
      <Link to="/explorar" className="text-[#D7FF2F] mt-4 inline-block">Voltar ao catálogo</Link>
    </div>
  );
  if (!p) return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid lg:grid-cols-12 gap-8">
      <Skeleton className="lg:col-span-8 aspect-video rounded-3xl bg-[#11111A]" />
      <div className="lg:col-span-4 space-y-4"><Skeleton className="h-10 w-3/4 bg-[#11111A]" /><Skeleton className="h-40 bg-[#11111A]" /></div>
    </div>
  );

  const route = TYPE_ROUTES.find((r) => r.type === p.type);
  const scenes = p.preview?.scenes || [];
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="product-page">
      <nav className="flex items-center gap-1 text-xs text-[#A7A9B8] mb-6" aria-label="breadcrumb">
        <Link to="/explorar" className="hover:text-white">Explorar</Link><ChevronRight size={12} />
        {route && <><Link to={route.to} className="hover:text-white">{route.label}</Link><ChevronRight size={12} /></>}
        <span className="text-white truncate">{p.title}</span>
      </nav>
      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          <div className={`rounded-3xl p-2 bg-[#11111A] border border-[#24243A] ${aspect === "9:16" ? "max-w-sm mx-auto" : aspect === "1:1" ? "max-w-xl mx-auto" : ""}`}>
            <MotionPreview preview={p.preview} type={p.type} aspect={aspect} sceneIndex={scene} onSceneChange={setScene} testId="product-preview" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {["9:16", "1:1", "16:9"].map((a) => (
              <button key={a} onClick={() => setAspect(a)} data-testid={`product-aspect-${a.replace(":", "x")}`}
                className={`h-9 px-3 rounded-lg text-xs font-mono border transition-colors duration-150 ${aspect === a ? "bg-[#D7FF2F] text-[#0B0B10] border-transparent" : "bg-[#11111A] border-[#24243A] text-[#A7A9B8] hover:text-white"}`}>{a}</button>
            ))}
            <span className="mx-1 h-5 w-px bg-[#24243A]" />
            {scenes.map((s, i) => (
              <button key={i} onClick={() => setScene(i)} data-testid={`product-scene-tab-${i}`}
                className={`h-9 px-3 rounded-lg text-xs border transition-colors duration-150 ${scene === i ? "border-[#D7FF2F] text-[#D7FF2F] bg-[#D7FF2F]/10" : "bg-[#11111A] border-[#24243A] text-[#A7A9B8] hover:text-white"}`}>
                {String(i + 1).padStart(2, "0")} {s.label}
              </button>
            ))}
          </div>
          <section className="pt-6">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-4"><Sparkles size={18} className="text-[#D7FF2F]" /> Dicas da mercadomotion</h2>
            <Tips tips={p.tips} />
          </section>
        </div>
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-24 space-y-5">
            <div className="flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded-md text-[11px] font-mono uppercase bg-[#151524] border border-[#24243A]" data-testid="product-type-badge">{TYPE_LABEL[p.type]}</span>
              <span className="px-2.5 py-1 rounded-md text-[11px] font-mono uppercase bg-[#151524] border border-[#24243A] inline-flex items-center gap-1"><Clock size={11} /> 15 segundos</span>
              <span className="px-2.5 py-1 rounded-md text-[11px] font-mono bg-[#151524] border border-[#24243A] inline-flex items-center gap-1"><Star size={11} className="text-[#FFD23F]" fill="#FFD23F" /> {p.rating}</span>
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" data-testid="product-title">{p.title}</h1>
              <p className="text-[#A7A9B8] mt-2">{p.subtitle}</p>
              <p className="text-xs text-[#6B6D80] mt-2">{p.category} • por {p.owner_name}</p>
            </div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl p-5 bg-[#11111A] border border-[#24243A] space-y-4">
              <Link to={`/estudio/${p.slug}`} data-testid="product-edit-in-studio-button"
                className="btn-lift w-full h-12 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2 glow-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                <Wand2 size={18} /> Editar no Estúdio
              </Link>
              <p className="text-xs text-[#A7A9B8] text-center">Edite grátis. Você só paga na hora de baixar o vídeo.</p>
              <ul className="space-y-2 pt-2 border-t border-[#24243A]">
                {(p.includes || []).map((f) => <li key={f} className="flex items-start gap-2 text-sm"><Check size={16} className="text-[#D7FF2F] mt-0.5 shrink-0" /> {f}</li>)}
              </ul>
            </motion.div>
            <p className="text-sm text-[#A7A9B8] leading-relaxed">{p.description}</p>
          </div>
        </aside>
      </div>
      {p.related?.length > 0 && (
        <section className="mt-20">
          <h2 className="text-2xl font-bold mb-6">Você também pode gostar</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">{p.related.map((r, i) => <ProductCard key={r.id} product={r} index={i} />)}</div>
        </section>
      )}
    </div>
  );
}
