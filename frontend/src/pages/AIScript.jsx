import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { toast } from "sonner";
import { Copy, History, Loader2, Sparkles, Trash2, Wand2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Markdown, { extractTags } from "@/components/Markdown";
import { useApp } from "@/context/AppContext";
import { API, errMsg, http, useAuthedHttp } from "@/lib/api";

const PLATFORMS = ["Reels / TikTok (9:16)", "YouTube (16:9)", "Anúncio Meta Ads", "Demo de produto SaaS", "Feed quadrado (1:1)", "Apresentação / Pitch"];
const DURATIONS = ["15s", "30s", "45s", "60s", "90s"];
const TONES = ["Energético", "Premium e elegante", "Divertido", "Urgente / oferta", "Inspirador", "Técnico e claro"];

export default function AIScript() {
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const { isSignedIn, getToken } = useAuth();
  const authed = useAuthedHttp();
  const { me } = useApp();
  const [models, setModels] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [form, setForm] = useState({ briefing: "", platform: PLATFORMS[0], duration: "30s", tone: TONES[0], model: "chatgpt", template_id: sp.get("template") || "none" });
  const [output, setOutput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [quota, setQuota] = useState(null);
  const [history, setHistory] = useState([]);
  const outRef = useRef(null);

  useEffect(() => {
    http.get("/ai/models").then(({ data }) => setModels(data.models)).catch(() => {});
    http.get("/products", { params: { type: "template", limit: 60, sort: "featured" } }).then(({ data }) => setTemplates(data.items)).catch(() => {});
  }, []);

  const loadMine = useCallback(async () => {
    if (!isSignedIn) return;
    try {
      const [q, h] = await Promise.all([authed("get", "/ai/quota"), authed("get", "/ai/roteiros")]);
      setQuota(q.data); setHistory(h.data);
    } catch {}
  }, [isSignedIn, authed]);
  useEffect(() => { loadMine(); }, [loadMine, me]);
  useEffect(() => { if (outRef.current) outRef.current.scrollTop = outRef.current.scrollHeight; }, [output]);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }));

  const generate = async () => {
    if (!isSignedIn) { toast("Entre para gerar roteiros"); navigate("/sign-in"); return; }
    if (form.briefing.trim().length < 5) { toast.error("Descreva seu vídeo com um pouco mais de detalhe"); return; }
    setOutput(""); setStreaming(true);
    try {
      const token = await getToken();
      const res = await fetch(`${API}/ai/roteiro`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...form, template_id: form.template_id === "none" ? null : form.template_id }),
      });
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.detail || "Falha ao gerar"); }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop();
        for (const e of events) {
          if (!e.startsWith("data: ")) continue;
          const msg = JSON.parse(e.slice(6));
          if (msg.delta) setOutput((o) => o + msg.delta);
          if (msg.error) toast.error(msg.error);
          if (msg.done) toast.success("Roteiro pronto e salvo no histórico");
        }
      }
    } catch (e) { toast.error(e.message || errMsg(e)); }
    finally { setStreaming(false); loadMine(); }
  };

  const tags = extractTags(output);
  const tpl = templates.find((t) => t.id === form.template_id);
  const apply = (text, slug) => {
    const t = extractTags(text);
    const target = slug || tpl?.slug || templates[0]?.slug;
    if (!target) { toast("Nenhum template disponível"); return; }
    if (!slug && !tpl) toast("Aplicado em um template em destaque — troque à vontade no catálogo");
    navigate(`/template/${target}?h=${encodeURIComponent(t.headline)}&s=${encodeURIComponent(t.sub)}`);
  };
  const copy = (text) => { navigator.clipboard.writeText(text); toast.success("Roteiro copiado"); };
  const remove = async (id) => {
    try { await authed("delete", `/ai/roteiros/${id}`); setHistory((h) => h.filter((x) => x.id !== id)); toast("Roteiro removido"); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" data-testid="ai-script-page">
      <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#2EE9C6]">Ferramenta premium</span>
      <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mt-2">Roteiro narrativo com IA</h1>
      <p className="text-[#A7A9B8] mt-3 max-w-2xl">Descreva seu vídeo. A IA escreve as cenas com texto na tela, narração, direção de motion e onde entram suas referências.</p>

      <div className="mt-8 grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 rounded-3xl bg-[#11111A] border border-[#24243A] p-6 space-y-4 h-fit">
          <label className="block">
            <span className="text-xs text-[#A7A9B8]">Briefing do vídeo</span>
            <textarea value={form.briefing} onChange={set("briefing")} rows={5} maxLength={2000} data-testid="ai-script-briefing-textarea"
              placeholder="Ex.: Lançamento de um app de finanças para freelancers que organiza notas fiscais e impostos automaticamente."
              className="mt-1 w-full px-3 py-2 rounded-xl bg-[#0B0B10] border border-[#24243A] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#2EE9C6]/60" />
          </label>
          {[["platform", "Plataforma", PLATFORMS], ["duration", "Duração", DURATIONS], ["tone", "Tom", TONES]].map(([k, label, opts]) => (
            <div key={k}>
              <span className="text-xs text-[#A7A9B8]">{label}</span>
              <Select value={form[k]} onValueChange={set(k)}>
                <SelectTrigger className="mt-1 h-11 rounded-xl bg-[#0B0B10] border-[#24243A]" data-testid={`ai-script-${k}-select`}><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#11111A] border-[#24243A]">{opts.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          ))}
          <div>
            <span className="text-xs text-[#A7A9B8]">Modelo de IA</span>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {models.map((m) => (
                <button key={m.id} onClick={() => set("model")(m.id)} data-testid={`ai-model-${m.id}`}
                  className={`h-11 rounded-xl text-xs font-semibold border transition-colors duration-150 hover:border-[#2EE9C6]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE9C6] ${form.model === m.id ? "bg-[#2EE9C6] text-[#0B0B10] border-transparent" : "bg-[#0B0B10] border-[#24243A] text-[#A7A9B8]"}`}>
                  {({ chatgpt: "ChatGPT", gemini: "Gemini Flash", gemini_pro: "Gemini Pro", claude: "Claude" })[m.id] || m.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="text-xs text-[#A7A9B8]">Adaptar a um template (opcional)</span>
            <Select value={form.template_id} onValueChange={set("template_id")}>
              <SelectTrigger className="mt-1 h-11 rounded-xl bg-[#0B0B10] border-[#24243A]" data-testid="ai-script-template-select"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-[#11111A] border-[#24243A] max-h-72">
                <SelectItem value="none">Nenhum</SelectItem>
                {templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <button onClick={generate} disabled={streaming} data-testid="ai-script-generate-button"
            className="btn-lift w-full h-12 rounded-xl bg-[#2EE9C6] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
            {streaming ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />} {streaming ? "Escrevendo..." : "Gerar roteiro"}
          </button>
          {quota && (
            <p className="text-xs text-[#A7A9B8]" data-testid="ai-script-quota">
              {quota.unlimited ? "Roteiros ilimitados no seu plano." : <>Restam <b className="text-white">{quota.remaining}</b> de {quota.limit} roteiros grátis hoje. <Link to="/precos" className="text-[#D7FF2F]">Ilimitado</Link></>}
            </p>
          )}
          {!isSignedIn && <p className="text-xs text-[#A7A9B8]">Entre na sua conta para ganhar 3 roteiros grátis por dia.</p>}
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-3xl bg-[#11111A] border border-[#24243A] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#24243A]">
              <span className="font-mono text-xs text-[#A7A9B8]">roteiro.md {streaming && <span className="text-[#2EE9C6]">• ao vivo</span>}</span>
              {output && !streaming && (
                <div className="flex gap-2">
                  <button onClick={() => copy(output)} className="h-8 px-3 rounded-lg bg-[#151524] text-xs inline-flex items-center gap-1" data-testid="ai-script-copy-button"><Copy size={12} /> Copiar</button>
                  {tags.headline && <button onClick={() => apply(output)} className="h-8 px-3 rounded-lg bg-[#D7FF2F] text-[#0B0B10] text-xs font-semibold inline-flex items-center gap-1" data-testid="ai-script-apply-button"><Wand2 size={12} /> Aplicar no template</button>}
                </div>
              )}
            </div>
            <div ref={outRef} className="p-6 min-h-[420px] max-h-[640px] overflow-y-auto" data-testid="ai-script-output">
              {output ? (
                <>
                  <div className={streaming ? "caret" : ""}><Markdown text={output} /></div>
                  {tags.headline && !streaming && (
                    <div className="mt-6 rounded-2xl p-4 bg-[#0B0B10] border border-[#D7FF2F]/40" data-testid="ai-script-headline-box">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#D7FF2F]">Título sugerido para o template</div>
                      <div className="font-display text-xl font-bold mt-1">{tags.headline}</div>
                      <div className="text-sm text-[#A7A9B8]">{tags.sub}</div>
                    </div>
                  )}
                </>
              ) : (
                <div className="h-[380px] grid place-items-center text-center text-[#6B6D80]">
                  <div><Sparkles size={36} className="mx-auto mb-3 text-[#2EE9C6]" /><p>Seu roteiro aparece aqui, palavra por palavra.</p></div>
                </div>
              )}
            </div>
          </div>

          {history.length > 0 && (
            <div>
              <h2 className="text-xl font-bold mb-3 flex items-center gap-2"><History size={18} /> Histórico</h2>
              <div className="grid sm:grid-cols-2 gap-3" data-testid="ai-script-history">
                {history.map((h) => (
                  <div key={h.id} className="rounded-2xl p-4 bg-[#11111A] border border-[#24243A]">
                    <div className="text-xs text-[#A7A9B8] font-mono">{new Date(h.created_at).toLocaleString("pt-BR")} • {h.model_label}</div>
                    <div className="text-sm font-medium mt-1 line-clamp-2">{h.briefing}</div>
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => setOutput(h.content)} className="h-8 px-3 rounded-lg bg-[#151524] text-xs" data-testid={`ai-history-open-${h.id}`}>Abrir</button>
                      <button onClick={() => copy(h.content)} className="h-8 px-3 rounded-lg bg-[#151524] text-xs">Copiar</button>
                      {h.template_slug && <button onClick={() => apply(h.content, h.template_slug)} className="h-8 px-3 rounded-lg bg-[#151524] text-xs text-[#D7FF2F]">Aplicar</button>}
                      <button onClick={() => remove(h.id)} className="h-8 w-8 grid place-items-center rounded-lg bg-[#151524] ml-auto" data-testid={`ai-history-delete-${h.id}`} aria-label="Excluir"><Trash2 size={12} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
