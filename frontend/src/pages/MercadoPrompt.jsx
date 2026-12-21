import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { motion } from "framer-motion";
import { ArrowRight, Crown, History, Loader2, Lock, Send, Sparkles, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import MotionPreview from "@/components/motion/MotionPreview";
import { errMsg, http, PLAN_NAME, useAuthedHttp } from "@/lib/api";

const TONES = ["Energético", "Premium", "Divertido", "Inspirador", "Direto ao ponto", "Urgente"];
const EXAMPLE = {
  title: "Lançamento do app Fluxo", summary: "Gancho com a dor do freelancer e CTA de download grátis.",
  scenes: [{ label: "Gancho", title: "Seu dinheiro some no fim do mês?", text: "Você não está sozinho." }, { label: "Problema", title: "Conta pessoal e da empresa misturadas", text: "Caos total." },
    { label: "Solução", title: "O Fluxo separa tudo sozinho", text: "Em 1 clique." }, { label: "Benefícios", title: "Relatórios • Metas • Pix", text: "" }, { label: "CTA", title: "Baixe grátis hoje", text: "Link na bio" }],
  palette: { bg: "#061113", accent: "#2EE9C6", text: "#EFFFFB" }, format: "9:16",
};
const inputCls = "w-full h-11 px-3 rounded-xl bg-[#0B0B10] border border-[#24243A] text-sm focus:outline-none focus:ring-2 focus:ring-[#2EE9C6]/60";

function PromptCard({ pr, onSend, onDelete, recommended, testId }) {
  return (
    <div className="rounded-3xl bg-[#11111A] border border-[#24243A] overflow-hidden" data-testid={testId}>
      <div className="grid md:grid-cols-[1fr_220px]">
        <div className="p-5 sm:p-6">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#2EE9C6]">{pr.model_label || "Exemplo"} • {pr.format}</div>
          <h3 className="text-xl font-bold mt-1">{pr.title}</h3>
          {pr.summary && <p className="text-sm text-[#A7A9B8] mt-1">{pr.summary}</p>}
          <ol className="mt-4 space-y-2">
            {pr.scenes.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm"><span className="font-mono text-[11px] text-[#6B6D80] w-12 shrink-0 pt-0.5">{String(i * 3).padStart(2, "0")}–{String(i * 3 + 3).padStart(2, "0")}s</span>
                <span><span className="font-semibold">{s.title}</span>{s.text && <span className="text-[#A7A9B8]"> — {s.text}</span>}</span></li>
            ))}
          </ol>
          {pr.palette && Object.keys(pr.palette).length > 0 && (
            <div className="mt-4 flex items-center gap-2 text-xs text-[#A7A9B8]">Cores: {Object.entries(pr.palette).map(([k, v]) => <span key={k} className="h-5 w-5 rounded-md border border-white/10" style={{ background: v }} title={`${k} ${v}`} />)}</div>
          )}
          {pr.tips?.length > 0 && <ul className="mt-3 text-xs text-[#A7A9B8] list-disc pl-4 space-y-1">{pr.tips.map((t) => <li key={t}>{t}</li>)}</ul>}
        </div>
        <div className="p-4 border-t md:border-t-0 md:border-l border-[#24243A] bg-[#0B0B10]">
          <MotionPreview preview={{ variant: "bold", mockup: "type", style: "impact", palette: { surface: "#151524", accent2: "#D7FF2F", ...pr.palette }, scenes: pr.scenes }} type="text" aspect="9:16" playing={false} compact />
        </div>
      </div>
      {onSend && (
        <div className="px-5 sm:px-6 py-4 border-t border-[#24243A] flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#A7A9B8] mr-1">Modelos recomendados:</span>
          {(recommended || []).map((r) => (
            <button key={r.slug} onClick={() => onSend(r.slug)} data-testid={`prompt-send-${r.slug}`}
              className="btn-lift h-9 px-3 rounded-lg bg-[#2EE9C6] text-[#0B0B10] text-xs font-semibold inline-flex items-center gap-1.5"><Send size={13} /> {r.title}</button>
          ))}
          {onDelete && <button onClick={onDelete} aria-label="Apagar prompt" className="ml-auto h-9 w-9 grid place-items-center rounded-lg border border-[#24243A] text-[#A7A9B8] hover:text-[#FF3B5C]" data-testid="prompt-delete-button"><Trash2 size={14} /></button>}
        </div>
      )}
    </div>
  );
}

export default function MercadoPrompt() {
  const { isSignedIn, isLoaded } = useAuth();
  const authed = useAuthedHttp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ product: "", goal: "", audience: "", tone: "Energético", format: "9:16", model: "chatgpt" });
  const [models, setModels] = useState([]);
  const [quota, setQuota] = useState(null);
  const [history, setHistory] = useState([]);
  const [catalog, setCatalog] = useState({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    http.get("/ai/models").then(({ data }) => setModels(data.models)).catch(() => {});
    http.get("/products", { params: { limit: 60 } }).then(({ data }) => setCatalog(Object.fromEntries(data.items.map((p) => [p.slug, p])))).catch(() => {});
  }, []);
  const refresh = useCallback(() => {
    if (!isSignedIn) return;
    authed("get", "/prompt/quota").then(({ data }) => setQuota(data)).catch(() => {});
    authed("get", "/prompt/history").then(({ data }) => setHistory(data)).catch(() => {});
  }, [authed, isSignedIn]);
  useEffect(() => { if (isLoaded) refresh(); }, [isLoaded, refresh]);

  const allowed = quota?.plan != null;
  const generate = async (e) => {
    e.preventDefault();
    if (form.product.trim().length < 2) return toast.error("Descreva o produto ou assunto do vídeo");
    setBusy(true); setResult(null);
    try {
      const { data } = await authed("post", "/prompt/generate", form);
      setResult(data); setQuota(data.quota); setHistory((h) => [data, ...h]);
      toast.success("Prompt pronto para o Estúdio");
    } catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };
  const send = (pr) => (slug) => navigate(`/estudio/${slug}?prompt=${pr.id}`);
  const recs = (pr) => (pr.recommended || []).map((s) => catalog[s] || { slug: s, title: s });
  const del = async (id) => {
    try { await authed("delete", `/prompt/item/${id}`); setHistory((h) => h.filter((x) => x.id !== id)); if (result?.id === id) setResult(null); } catch (er) { toast.error(errMsg(er)); }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12" data-testid="mercado-prompt-page">
      <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#2EE9C6]">Mercado Prompt</span>
      <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mt-2 max-w-3xl">Descreva o vídeo. A IA entrega o prompt pronto para o Estúdio.</h1>
      <p className="text-[#A7A9B8] mt-3 max-w-2xl">Texto de cada cena dos 15s, cores sugeridas e os modelos ideais. Um clique e o modelo abre já editado.</p>

      <div className="mt-10 grid lg:grid-cols-[420px_1fr] gap-6 items-start">
        <form onSubmit={generate} className="rounded-3xl p-6 bg-[#11111A] border border-[#24243A] space-y-4 lg:sticky lg:top-24" data-testid="prompt-form">
          <label className="block text-sm font-medium">Produto ou assunto
            <Textarea value={form.product} onChange={(e) => set("product")(e.target.value)} maxLength={300} rows={3} disabled={!allowed}
              placeholder="Ex.: App de finanças para freelancers que separa as contas automaticamente" className="mt-1.5 bg-[#0B0B10] border-[#24243A]" data-testid="prompt-product-input" />
          </label>
          <label className="block text-sm font-medium">Objetivo
            <input value={form.goal} onChange={(e) => set("goal")(e.target.value)} maxLength={200} disabled={!allowed} placeholder="Gerar downloads, vender, engajar..." className={`${inputCls} mt-1.5`} data-testid="prompt-goal-input" />
          </label>
          <label className="block text-sm font-medium">Público
            <input value={form.audience} onChange={(e) => set("audience")(e.target.value)} maxLength={200} disabled={!allowed} placeholder="Freelancers de 25 a 40 anos" className={`${inputCls} mt-1.5`} data-testid="prompt-audience-input" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div><span className="text-sm font-medium">Tom</span>
              <Select value={form.tone} onValueChange={set("tone")} disabled={!allowed}>
                <SelectTrigger className="mt-1.5 h-11 bg-[#0B0B10] border-[#24243A]" data-testid="prompt-tone-select"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#11111A] border-[#24243A]">{TONES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select></div>
            <div><span className="text-sm font-medium">Formato</span>
              <Select value={form.format} onValueChange={set("format")} disabled={!allowed}>
                <SelectTrigger className="mt-1.5 h-11 bg-[#0B0B10] border-[#24243A]" data-testid="prompt-format-select"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#11111A] border-[#24243A]">{["9:16", "1:1", "16:9"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select></div>
          </div>
          <div><span className="text-sm font-medium">IA</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {models.map((m) => (
                <button type="button" key={m.id} onClick={() => set("model")(m.id)} disabled={!allowed} data-testid={`prompt-model-${m.id}`}
                  className={`h-10 rounded-xl text-xs font-semibold border transition-colors duration-150 disabled:opacity-50 ${form.model === m.id ? "bg-[#2EE9C6] text-[#0B0B10] border-transparent" : "bg-[#0B0B10] border-[#24243A] text-[#A7A9B8] hover:border-[#2EE9C6]/60"}`}>
                  {({ chatgpt: "ChatGPT", gemini: "Gemini Flash", gemini_pro: "Gemini Pro", claude: "Claude" })[m.id] || m.label}
                </button>
              ))}
            </div>
          </div>
          {!isSignedIn ? (
            <Link to="/sign-in?redirect=/mercado-prompt" className="btn-lift w-full h-12 rounded-xl bg-[#2EE9C6] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2" data-testid="prompt-sign-in-button">Entrar para usar</Link>
          ) : quota === null ? <Skeleton className="h-12 rounded-xl bg-[#151524]" /> : !allowed ? (
            <div className="rounded-2xl p-4 border border-[#2EE9C6]/30 bg-[#2EE9C6]/5" data-testid="prompt-locked">
              <div className="flex items-center gap-2 font-semibold text-sm"><Lock size={15} className="text-[#2EE9C6]" /> Exclusivo para assinantes</div>
              <p className="text-xs text-[#A7A9B8] mt-1">Plano Mensal: 20 gerações por mês. Plano Premium: ilimitado.</p>
              <Link to="/precos" className="btn-lift mt-3 w-full h-11 rounded-xl bg-[#2EE9C6] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2" data-testid="prompt-upgrade-button"><Crown size={16} /> Fazer upgrade</Link>
            </div>
          ) : (
            <>
              <button type="submit" disabled={busy || !quota.allowed} data-testid="prompt-generate-button"
                className="btn-lift w-full h-12 rounded-xl bg-[#2EE9C6] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50">
                {busy ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />} {busy ? "Criando seu prompt..." : "Gerar prompt"}
              </button>
              <p className="text-xs text-[#A7A9B8] text-center" data-testid="prompt-quota">
                {PLAN_NAME[quota.plan]} • {quota.limit == null ? "gerações ilimitadas" : `${quota.remaining} de ${quota.limit} gerações restantes este mês`}
              </p>
              {!quota.allowed && <Link to="/precos" className="block text-center text-xs text-[#D7FF2F] hover:underline" data-testid="prompt-limit-upgrade">Limite do mês atingido — faça upgrade para o Premium</Link>}
            </>
          )}
        </form>

        <div className="space-y-6 min-w-0">
          {busy && <Skeleton className="h-80 rounded-3xl bg-[#11111A]" data-testid="prompt-loading" />}
          {result && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <PromptCard pr={result} onSend={send(result)} recommended={recs(result)} testId="prompt-result" />
            </motion.div>
          )}
          {!result && !busy && (
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-[#A7A9B8] mb-3">Exemplo de prompt</div>
              <PromptCard pr={EXAMPLE} testId="prompt-example" />
              {!allowed && <p className="text-sm text-[#A7A9B8] mt-4 flex items-center gap-2"><Wand2 size={15} className="text-[#2EE9C6]" /> Assinantes mandam o prompt direto para o Mercado Estúdio. <Link to="/precos" className="text-[#D7FF2F] inline-flex items-center gap-1">Ver planos <ArrowRight size={14} /></Link></p>}
            </div>
          )}
          {history.filter((h) => h.id !== result?.id).length > 0 && (
            <section data-testid="prompt-history">
              <h2 className="text-lg font-bold flex items-center gap-2 mb-3"><History size={18} className="text-[#2EE9C6]" /> Seus prompts</h2>
              <div className="space-y-4">
                {history.filter((h) => h.id !== result?.id).slice(0, 10).map((h) => (
                  <PromptCard key={h.id} pr={h} onSend={send(h)} onDelete={() => del(h.id)} recommended={recs(h)} testId={`prompt-history-${h.id}`} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
