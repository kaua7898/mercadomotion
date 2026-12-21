import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, Crown, Download, ImagePlus, Loader2, Lock, Palette, Pause, Play, RectangleHorizontal, Sparkles, Type, Wand2, X, BarChart3 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import MotionPreview, { useImage } from "@/components/motion/MotionPreview";
import { buildCfg, exportVideo, pickMime } from "@/components/motion/engine";
import { Tips } from "@/pages/ProductPage";
import { useApp } from "@/context/AppContext";
import { brl, errMsg, PLAN_NAME, saveFile, TYPE_LABEL, useAuthedHttp } from "@/lib/api";
import { useCheckout } from "@/lib/checkout";

const ASPECTS = [["9:16", "Reels, TikTok, Shorts"], ["1:1", "Feed e anúncios"], ["16:9", "YouTube e sites"]];
const SWATCHES = [
  { bg: "#0B0B10", accent: "#D7FF2F", text: "#F5F6FA" }, { bg: "#061113", accent: "#2EE9C6", text: "#EFFFFB" },
  { bg: "#0E0A08", accent: "#FF5A1F", text: "#FFF7F0" }, { bg: "#0A0B14", accent: "#7AA2FF", text: "#F2F4FF" },
  { bg: "#140A0E", accent: "#FF3B5C", text: "#FFF1F4" }, { bg: "#F5F1E8", accent: "#111111", text: "#141414" },
];
const SCREEN_MOCKS = new Set(["dashboard", "phone", "browser", "social", "product"]);
const inputCls = "w-full h-10 px-3 rounded-lg bg-[#0B0B10] border border-[#24243A] text-sm focus:outline-none focus:ring-2 focus:ring-[#D7FF2F]/60";

async function downscale(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob((b) => res(new File([b], "imagem.jpg", { type: "image/jpeg" })), "image/jpeg", 0.88));
}

export default function Studio() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const authed = useAuthedHttp();
  const { me } = useApp();
  const { busy, buyItem, subscribe, upgrade } = useCheckout();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [edits, setEdits] = useState(null);
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [saved, setSaved] = useState("idle");
  const [imgUrl, setImgUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [exporting, setExporting] = useState(null);
  const [auto, setAuto] = useState({ script: "", model: "chatgpt", promptId: "", busy: false });
  const [models, setModels] = useState([]);
  const [prompts, setPrompts] = useState([]);
  const [quota, setQuota] = useState(null);
  const saveTimer = useRef(null);
  const first = useRef(true);

  const load = useCallback(async () => {
    try {
      const { data } = await authed("get", `/studio/${slug}`);
      setData(data);
      const sc = (data.product.preview?.scenes || []).map((s, i) => ({ title: data.edits?.scenes?.[i]?.title ?? s.title, text: data.edits?.scenes?.[i]?.text ?? s.text ?? "" }));
      setEdits({ scenes: sc, palette: data.edits?.palette || {}, aspect: data.edits?.aspect || "9:16", image_id: data.edits?.image_id || null,
        chart_values: data.edits?.chart_values || [], prompt_id: data.edits?.prompt_id || null });
      first.current = true;
    } catch (e) { setErr(errMsg(e)); }
  }, [authed, slug]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    authed("get", "/ai/models").then(({ data }) => setModels(data.models)).catch(() => {});
    authed("get", "/prompt/quota").then(({ data }) => setQuota(data)).catch(() => {});
    authed("get", "/prompt/history").then(({ data }) => setPrompts(data)).catch(() => {});
  }, [authed]);

  // customer image (private) -> blob url
  useEffect(() => {
    if (!edits?.image_id) { setImgUrl(null); return undefined; }
    let url;
    authed("get", `/studio/media/${edits.image_id}`, undefined, { responseType: "blob" })
      .then(({ data }) => { url = URL.createObjectURL(data); setImgUrl(url); }).catch(() => setImgUrl(null));
    return () => url && URL.revokeObjectURL(url);
  }, [edits?.image_id, authed]);
  const img = useImage(imgUrl);

  const p = data?.product;
  const access = data?.access;

  const save = useCallback(async (e) => {
    if (!p || !e) return;
    setSaved("saving");
    try { await authed("put", `/studio/${p.id}/project`, e); setSaved("saved"); } catch (er) { setSaved("error"); toast.error(errMsg(er)); }
  }, [authed, p]);
  useEffect(() => {
    if (!edits) return undefined;
    if (first.current) { first.current = false; return undefined; }
    clearTimeout(saveTimer.current);
    setSaved("pending");
    saveTimer.current = setTimeout(() => save(edits), 900);
    return () => clearTimeout(saveTimer.current);
  }, [edits, save]);

  // prompt sent from Mercado Prompt
  const applyResult = useCallback((r, label) => {
    setEdits((e) => ({ ...e, scenes: e.scenes.map((s, i) => r.scenes?.[i] ? { title: r.scenes[i].title || s.title, text: r.scenes[i].text ?? s.text } : s),
      palette: { ...e.palette, ...(r.palette || {}) }, aspect: r.format || e.aspect,
      chart_values: r.chart_values?.length ? r.chart_values : e.chart_values }));
    if (r.quota) setQuota(r.quota);
    toast.success(label);
  }, []);
  useEffect(() => {
    const pid = params.get("prompt");
    if (!pid || !p || !edits) return;
    params.delete("prompt"); setParams(params, { replace: true });
    authed("post", "/prompt/apply", { product_id: p.id, prompt_id: pid })
      .then(({ data }) => { applyResult(data, "Prompt do Mercado Prompt aplicado no modelo"); setEdits((e) => ({ ...e, prompt_id: pid })); })
      .catch((e) => toast.error(errMsg(e)));
  }, [p, edits, params]); // eslint-disable-line react-hooks/exhaustive-deps

  const runAuto = async () => {
    setAuto((a) => ({ ...a, busy: true }));
    try {
      const body = auto.promptId ? { product_id: p.id, prompt_id: auto.promptId } : { product_id: p.id, script: auto.script, model: auto.model };
      const { data } = await authed("post", "/prompt/apply", body);
      applyResult(data, "Cenas preenchidas pela IA");
    } catch (e) { toast.error(errMsg(e)); } finally { setAuto((a) => ({ ...a, busy: false })); }
  };

  const setScene_ = (i, k, v) => setEdits((e) => ({ ...e, scenes: e.scenes.map((s, j) => (j === i ? { ...s, [k]: v } : s)) }));
  const setPal = (k, v) => setEdits((e) => ({ ...e, palette: { ...e.palette, [k]: v } }));
  const pal = useMemo(() => ({ bg: "#0B0B10", accent: "#D7FF2F", text: "#F5F6FA", ...(p?.preview?.palette || {}), ...(edits?.palette || {}) }), [p, edits]);
  const chartVals = edits?.chart_values?.length ? edits.chart_values : p?.preview?.chart?.values || [];

  const onUpload = async (f) => {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return toast.error("Use uma imagem JPG, PNG ou WEBP");
    setUploading(true);
    try {
      const small = await downscale(f);
      const fd = new FormData(); fd.append("file", small);
      const { data } = await authed("post", "/studio/uploads", fd);
      setEdits((e) => ({ ...e, image_id: data.id }));
      toast.success("Imagem aplicada na tela");
    } catch (e) { toast.error(errMsg(e)); } finally { setUploading(false); }
  };

  const flush = async () => { clearTimeout(saveTimer.current); await save(edits); };

  const download = async () => {
    if (!access.can_export) { await flush(); setCheckout(true); return; }
    if (!pickMime()) return toast.error("Seu navegador não grava vídeo. Use Chrome, Edge ou Safari.");
    try {
      await flush();
      await authed("post", `/studio/${p.id}/export`);
      setExporting(0);
      setPlaying(false);
      const cfg = buildCfg({ type: p.type, preview: p.preview, edits, image: img });
      const out = await exportVideo({ cfg, aspect: edits.aspect, watermark: false, onProgress: (x) => setExporting(Math.round(x * 100)) });
      saveFile(out.blob, `${p.slug}-${edits.aspect.replace(":", "x")}-mercadomotion.${out.ext}`);
      toast.success(`Vídeo baixado (${out.ext.toUpperCase()} ${out.width}x${out.height})`);
    } catch (e) { toast.error(errMsg(e)); } finally { setExporting(null); setPlaying(true); }
  };

  if (err) return (
    <div className="max-w-xl mx-auto px-4 py-24" data-testid="studio-error">
      <h1 className="text-2xl font-bold">Não foi possível abrir o Estúdio</h1>
      <p className="text-[#A7A9B8] mt-2">{err}</p>
      <button onClick={() => { setErr(null); load(); }} className="mt-6 h-11 px-5 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold" data-testid="studio-retry-button">Tentar de novo</button>
    </div>
  );
  if (!data || !edits) return (
    <div className="h-[calc(100vh-64px)] grid lg:grid-cols-[360px_1fr] gap-4 p-4" data-testid="studio-loading">
      <Skeleton className="rounded-2xl bg-[#11111A]" /><Skeleton className="rounded-2xl bg-[#11111A]" />
    </div>
  );

  const hasImage = p.type === "mockup" || (p.type === "template" && SCREEN_MOCKS.has(p.preview?.mockup));
  const previewW = edits.aspect === "9:16" ? "max-w-[min(100%,calc((100vh-260px)*9/16))]" : edits.aspect === "1:1" ? "max-w-[min(100%,calc(100vh-260px))]" : "max-w-[min(100%,calc((100vh-260px)*16/9))]";
  const savedLabel = { idle: "Salvo", saved: "Salvo", saving: "Salvando...", pending: "Alterações não salvas", error: "Erro ao salvar" }[saved];

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#07070A]" data-testid="studio-page">
      {/* top bar */}
      <div className="border-b border-[#24243A] bg-[#0B0B10]">
        <div className="px-4 lg:px-6 h-16 flex items-center gap-3">
          <Link to="/estudio" className="grid place-items-center h-10 w-10 rounded-xl bg-[#11111A] border border-[#24243A] hover:border-[#D7FF2F]/60" aria-label="Meus vídeos" data-testid="studio-back-button"><ArrowLeft size={18} /></Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#D7FF2F]">Mercado Estúdio <span className="text-[#6B6D80]">• {TYPE_LABEL[p.type]} • 15s</span></div>
            <h1 className="font-semibold truncate" data-testid="studio-title">{p.title}</h1>
          </div>
          <span className={`hidden sm:inline-flex ml-2 text-xs ${saved === "error" ? "text-[#FF3B5C]" : "text-[#A7A9B8]"}`} data-testid="studio-save-status">{saved === "saving" ? <Loader2 size={12} className="animate-spin mr-1" /> : <Check size={12} className="mr-1" />}{savedLabel}</span>
          <div className="ml-auto flex items-center gap-2">
            {access.can_export && <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#2FE38C]/10 text-[#2FE38C] border border-[#2FE38C]/30" data-testid="studio-unlocked-badge"><Check size={12} /> {access.reason === "plan" ? `Incluso no ${PLAN_NAME[access.plan]}` : "Liberado"}</span>}
            <button onClick={download} disabled={exporting !== null} data-testid="studio-download-button"
              className="btn-lift h-11 px-5 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold inline-flex items-center gap-2 glow-lime disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              <Download size={18} /> {access.can_export ? "Baixar vídeo" : `Baixar vídeo — ${brl(access.price_cents)}`}
            </button>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[380px_1fr] min-h-[calc(100vh-128px)]">
        {/* controls */}
        <aside className="border-r border-[#24243A] bg-[#0B0B10] lg:h-[calc(100vh-128px)] lg:overflow-y-auto" data-testid="studio-controls">
          <Tabs defaultValue="text" className="p-4">
            <TabsList className="w-full grid grid-cols-4 bg-[#11111A] h-11">
              <TabsTrigger value="text" data-testid="studio-tab-text" className="data-[state=active]:bg-[#D7FF2F] data-[state=active]:text-[#0B0B10]"><Type size={15} /></TabsTrigger>
              <TabsTrigger value="style" data-testid="studio-tab-style" className="data-[state=active]:bg-[#D7FF2F] data-[state=active]:text-[#0B0B10]"><Palette size={15} /></TabsTrigger>
              <TabsTrigger value="media" data-testid="studio-tab-media" className="data-[state=active]:bg-[#D7FF2F] data-[state=active]:text-[#0B0B10]">{p.type === "data" ? <BarChart3 size={15} /> : <ImagePlus size={15} />}</TabsTrigger>
              <TabsTrigger value="auto" data-testid="studio-tab-auto" className="data-[state=active]:bg-[#2EE9C6] data-[state=active]:text-[#0B0B10]"><Sparkles size={15} /></TabsTrigger>
            </TabsList>

            <TabsContent value="text" className="space-y-3 mt-4">
              <h2 className="text-sm font-semibold">Texto de cada cena</h2>
              {edits.scenes.map((s, i) => (
                <div key={i} onFocus={() => setScene(i)} className={`rounded-xl p-3 border transition-colors duration-150 ${scene === i ? "border-[#D7FF2F]/60 bg-[#D7FF2F]/5" : "border-[#24243A] bg-[#11111A]"}`}>
                  <div className="text-[11px] font-mono uppercase text-[#A7A9B8] mb-2">{String(i + 1).padStart(2, "0")} — {p.preview.scenes[i]?.label || `Cena ${i + 1}`}</div>
                  <input value={s.title} maxLength={90} onChange={(e) => setScene_(i, "title", e.target.value)} className={inputCls} placeholder="Texto principal" data-testid={`studio-scene-title-${i}`} />
                  <input value={s.text} maxLength={120} onChange={(e) => setScene_(i, "text", e.target.value)} className={`${inputCls} mt-2 h-9 text-xs`} placeholder="Texto de apoio (opcional)" data-testid={`studio-scene-text-${i}`} />
                </div>
              ))}
            </TabsContent>

            <TabsContent value="style" className="space-y-5 mt-4">
              <div>
                <h2 className="text-sm font-semibold mb-2 flex items-center gap-2"><RectangleHorizontal size={15} /> Formato</h2>
                <div className="grid grid-cols-3 gap-2">
                  {ASPECTS.map(([a, d]) => (
                    <button key={a} onClick={() => setEdits((e) => ({ ...e, aspect: a }))} data-testid={`studio-aspect-${a.replace(":", "x")}`}
                      className={`rounded-xl p-2.5 text-left border transition-colors duration-150 ${edits.aspect === a ? "border-[#D7FF2F] bg-[#D7FF2F]/10" : "border-[#24243A] bg-[#11111A] hover:border-[#D7FF2F]/40"}`}>
                      <div className="font-mono text-sm font-semibold">{a}</div><div className="text-[10px] text-[#A7A9B8] leading-tight mt-0.5">{d}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h2 className="text-sm font-semibold mb-2">Cores</h2>
                <div className="grid grid-cols-3 gap-2">
                  {[["bg", "Fundo"], ["accent", "Destaque"], ["text", "Texto"]].map(([k, l]) => (
                    <label key={k} className="rounded-xl p-2.5 border border-[#24243A] bg-[#11111A] cursor-pointer">
                      <span className="text-[11px] text-[#A7A9B8]">{l}</span>
                      <span className="mt-1.5 flex items-center gap-2">
                        <input type="color" value={pal[k]} onChange={(e) => setPal(k, e.target.value.toUpperCase())} data-testid={`studio-color-${k}`} className="h-7 w-7 rounded-md bg-transparent border-0 cursor-pointer" />
                        <span className="font-mono text-[10px]">{pal[k]}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {SWATCHES.map((s, i) => (
                    <button key={i} onClick={() => setEdits((e) => ({ ...e, palette: { ...e.palette, ...s } }))} aria-label={`Paleta ${i + 1}`} data-testid={`studio-swatch-${i}`}
                      className="h-9 w-14 rounded-lg border border-[#24243A] overflow-hidden flex hover:scale-105 transition-transform duration-150">
                      <span className="flex-1" style={{ background: s.bg }} /><span className="flex-1" style={{ background: s.accent }} />
                    </button>
                  ))}
                  <button onClick={() => setEdits((e) => ({ ...e, palette: {} }))} className="h-9 px-3 rounded-lg text-xs border border-[#24243A] text-[#A7A9B8] hover:text-white" data-testid="studio-palette-reset">Original</button>
                </div>
              </div>
              <Tips tips={p.tips} compact />
            </TabsContent>

            <TabsContent value="media" className="space-y-4 mt-4">
              {p.type === "data" ? (
                <div>
                  <h2 className="text-sm font-semibold mb-1">Valores do gráfico</h2>
                  <p className="text-xs text-[#A7A9B8] mb-3">{p.preview.chart?.kind === "donut" ? "O primeiro valor é o percentual destacado." : "Edite cada número; o gráfico se ajusta sozinho."}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {chartVals.map((v, i) => (
                      <label key={i} className="text-[11px] text-[#A7A9B8]">{p.preview.chart?.labels?.[i] || `Valor ${i + 1}`}
                        <input type="number" value={v} onChange={(e) => { const n = [...chartVals]; n[i] = Number(e.target.value) || 0; setEdits((x) => ({ ...x, chart_values: n })); }}
                          className={`${inputCls} mt-1`} data-testid={`studio-chart-value-${i}`} />
                      </label>
                    ))}
                  </div>
                </div>
              ) : hasImage ? (
                <div>
                  <h2 className="text-sm font-semibold mb-1">Imagem da tela</h2>
                  <p className="text-xs text-[#A7A9B8] mb-3">Coloque um print do seu app, site ou produto na tela do {p.type === "mockup" ? "aparelho" : "mockup"}. Sem imagem, aparece a tela de exemplo da mercadomotion.ai.</p>
                  <label className={`flex flex-col items-center justify-center gap-2 h-36 rounded-2xl border-2 border-dashed cursor-pointer transition-colors duration-150 ${uploading ? "border-[#D7FF2F]/60" : "border-[#24243A] hover:border-[#D7FF2F]/50"}`} data-testid="studio-image-dropzone">
                    {uploading ? <Loader2 className="animate-spin text-[#D7FF2F]" /> : <ImagePlus className="text-[#D7FF2F]" />}
                    <span className="text-sm">{uploading ? "Enviando..." : "Escolher imagem"}</span>
                    <span className="text-[11px] text-[#6B6D80]">JPG, PNG ou WEBP • até 8 MB</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onUpload(e.target.files?.[0])} data-testid="studio-image-input" />
                  </label>
                  {edits.image_id && (
                    <button onClick={() => setEdits((e) => ({ ...e, image_id: null }))} className="mt-3 inline-flex items-center gap-1 text-xs text-[#A7A9B8] hover:text-white" data-testid="studio-image-remove"><X size={14} /> Remover imagem e voltar ao exemplo</button>
                  )}
                </div>
              ) : <p className="text-sm text-[#A7A9B8]">Este modelo é só tipografia — edite os textos e as cores.</p>}
            </TabsContent>

            <TabsContent value="auto" className="mt-4">
              <div className="rounded-2xl p-4 border border-[#2EE9C6]/30 bg-[#2EE9C6]/5">
                <h2 className="font-semibold flex items-center gap-2"><Wand2 size={16} className="text-[#2EE9C6]" /> Edição automática pelo roteiro</h2>
                <p className="text-xs text-[#A7A9B8] mt-1">Cole seu roteiro ou escolha um prompt salvo. A IA preenche as cenas deste modelo.</p>
                {!access.auto_edit ? (
                  <div className="mt-4 rounded-xl p-4 bg-[#0B0B10] border border-[#24243A]" data-testid="studio-auto-locked">
                    <div className="flex items-center gap-2 text-sm font-semibold"><Lock size={15} className="text-[#2EE9C6]" /> Exclusivo para assinantes</div>
                    <p className="text-xs text-[#A7A9B8] mt-1">Assine para usar a IA no Estúdio e o Mercado Prompt.</p>
                    <Link to="/precos" className="btn-lift mt-3 inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#2EE9C6] text-[#0B0B10] text-sm font-semibold" data-testid="studio-auto-upgrade-button"><Crown size={15} /> Ver planos</Link>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {prompts.length > 0 && (
                      <Select value={auto.promptId || "none"} onValueChange={(v) => setAuto((a) => ({ ...a, promptId: v === "none" ? "" : v }))}>
                        <SelectTrigger className="h-10 bg-[#0B0B10] border-[#24243A]" data-testid="studio-auto-prompt-select"><SelectValue placeholder="Prompt salvo" /></SelectTrigger>
                        <SelectContent className="bg-[#11111A] border-[#24243A]">
                          <SelectItem value="none">Colar roteiro novo</SelectItem>
                          {prompts.map((pr) => <SelectItem key={pr.id} value={pr.id}>{pr.title}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    )}
                    {!auto.promptId && (
                      <>
                        <Textarea value={auto.script} onChange={(e) => setAuto((a) => ({ ...a, script: e.target.value }))} maxLength={4000} rows={6}
                          placeholder="Ex.: Meu app de finanças ajuda freelancers a separar o dinheiro da empresa. Quero um vídeo para Reels com tom divertido e CTA para baixar grátis."
                          className="bg-[#0B0B10] border-[#24243A] text-sm" data-testid="studio-auto-script-input" />
                        <Select value={auto.model} onValueChange={(v) => setAuto((a) => ({ ...a, model: v }))}>
                          <SelectTrigger className="h-10 bg-[#0B0B10] border-[#24243A]" data-testid="studio-auto-model-select"><SelectValue /></SelectTrigger>
                          <SelectContent className="bg-[#11111A] border-[#24243A]">{models.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}</SelectContent>
                        </Select>
                      </>
                    )}
                    <button onClick={runAuto} disabled={auto.busy || (!auto.promptId && auto.script.trim().length < 10)} data-testid="studio-auto-apply-button"
                      className="btn-lift w-full h-11 rounded-xl bg-[#2EE9C6] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50">
                      {auto.busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />} {auto.promptId ? "Aplicar prompt" : "Preencher cenas com IA"}
                    </button>
                    {quota && <p className="text-[11px] text-[#A7A9B8]" data-testid="studio-auto-quota">{quota.limit == null ? "Gerações ilimitadas no seu plano" : `${quota.remaining} de ${quota.limit} gerações restantes este mês`}</p>}
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </aside>

        {/* stage */}
        <section className="flex flex-col min-w-0">
          <div className="flex-1 grid place-items-center p-4 lg:p-8 noise">
            <div className={`w-full ${previewW}`}>
              <div className="rounded-2xl p-1.5 bg-[#11111A] border border-[#24243A] shadow-[0_40px_120px_rgba(0,0,0,0.6)]">
                <MotionPreview preview={p.preview} type={p.type} edits={edits} image={img} aspect={edits.aspect} playing={playing}
                  sceneIndex={scene} onSceneChange={setScene} watermark={!access.can_export} testId="studio-preview" />
              </div>
            </div>
          </div>
          <div className="border-t border-[#24243A] bg-[#0B0B10] px-4 py-3 flex items-center gap-3 overflow-x-auto" data-testid="studio-scene-bar">
            <button onClick={() => setPlaying((v) => !v)} aria-label={playing ? "Pausar" : "Reproduzir"} data-testid="studio-play-toggle"
              className="shrink-0 grid place-items-center h-10 w-10 rounded-xl bg-[#D7FF2F] text-[#0B0B10]">{playing ? <Pause size={16} /> : <Play size={16} />}</button>
            {edits.scenes.map((s, i) => (
              <button key={i} onClick={() => setScene(i)} data-testid={`studio-scene-chip-${i}`}
                className={`shrink-0 w-40 text-left rounded-xl px-3 py-2 border transition-colors duration-150 ${scene === i ? "border-[#D7FF2F] bg-[#D7FF2F]/10" : "border-[#24243A] bg-[#11111A] hover:border-[#D7FF2F]/40"}`}>
                <div className="text-[10px] font-mono text-[#A7A9B8]">{String(i * 3).padStart(2, "0")}s–{String(i * 3 + 3).padStart(2, "0")}s</div>
                <div className="text-xs font-semibold truncate">{s.title || "—"}</div>
              </button>
            ))}
            <span className="shrink-0 ml-auto text-[11px] font-mono text-[#6B6D80]">15s • {edits.aspect} • 1080p</span>
          </div>
        </section>
      </div>

      {/* checkout panel */}
      <Dialog open={checkout} onOpenChange={setCheckout}>
        <DialogContent className="bg-[#11111A] border-[#24243A] max-w-lg" data-testid="studio-checkout-dialog">
          <DialogHeader>
            <DialogTitle className="text-2xl">Baixar sem marca d'água</DialogTitle>
            <DialogDescription className="text-[#A7A9B8]">MP4 de 15s em 1080p. Depois de liberado, o modelo fica em Meus vídeos para editar e baixar quantas vezes quiser.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="rounded-2xl p-4 border border-[#D7FF2F]/50 bg-[#D7FF2F]/5 flex items-center justify-between gap-3">
              <div><div className="font-semibold">Só este vídeo</div><div className="text-xs text-[#A7A9B8]">{TYPE_LABEL[p.type]} • liberado para sempre</div></div>
              <button onClick={() => buyItem(p.id)} disabled={!!busy} data-testid="checkout-buy-item-button"
                className="btn-lift shrink-0 h-11 px-4 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold inline-flex items-center gap-2 disabled:opacity-60">
                {busy === "item" && <Loader2 size={15} className="animate-spin" />} {brl(access.price_cents)}
              </button>
            </div>
            {!access.plan && (
              <>
                {access.mensal_covers && (
                  <div className="rounded-2xl p-4 border border-[#24243A] bg-[#0B0B10] flex items-center justify-between gap-3">
                    <div><div className="font-semibold">Plano Mensal</div><div className="text-xs text-[#A7A9B8]">Templates, texto e gráficos + Mercado Prompt (20/mês)</div></div>
                    <button onClick={() => subscribe("mm_mensal", `/estudio/${p.slug}`)} disabled={!!busy} data-testid="checkout-subscribe-mensal-button"
                      className="btn-lift shrink-0 h-11 px-4 rounded-xl bg-[#151524] border border-[#24243A] font-semibold inline-flex items-center gap-2 hover:border-[#D7FF2F]/60 disabled:opacity-60">
                      {busy === "mm_mensal" && <Loader2 size={15} className="animate-spin" />} R$ 19,90/mês</button>
                  </div>
                )}
                <div className="rounded-2xl p-4 border border-[#24243A] bg-[#0B0B10] flex items-center justify-between gap-3">
                  <div><div className="font-semibold flex items-center gap-1.5"><Crown size={14} className="text-[#FFD23F]" /> Plano Premium</div><div className="text-xs text-[#A7A9B8]">Tudo liberado, inclusive mockups + IA ilimitada</div></div>
                  <button onClick={() => subscribe("mm_premium", `/estudio/${p.slug}`)} disabled={!!busy} data-testid="checkout-subscribe-premium-button"
                    className="btn-lift shrink-0 h-11 px-4 rounded-xl bg-[#151524] border border-[#24243A] font-semibold inline-flex items-center gap-2 hover:border-[#D7FF2F]/60 disabled:opacity-60">
                    {busy === "mm_premium" && <Loader2 size={15} className="animate-spin" />} R$ 29,90/mês</button>
                </div>
              </>
            )}
            {access.can_upgrade && (
              <div className="rounded-2xl p-4 border border-[#24243A] bg-[#0B0B10] flex items-center justify-between gap-3">
                <div><div className="font-semibold flex items-center gap-1.5"><Crown size={14} className="text-[#FFD23F]" /> Upgrade para o Premium</div><div className="text-xs text-[#A7A9B8]">Libera todos os mockups. Você paga só a diferença proporcional.</div></div>
                <button onClick={async () => { if (await upgrade()) { setCheckout(false); load(); } }} disabled={!!busy} data-testid="checkout-upgrade-button"
                  className="btn-lift shrink-0 h-11 px-4 rounded-xl bg-[#151524] border border-[#24243A] font-semibold inline-flex items-center gap-2 hover:border-[#D7FF2F]/60 disabled:opacity-60">
                  {busy === "upgrade" && <Loader2 size={15} className="animate-spin" />} Fazer upgrade</button>
              </div>
            )}
            <p className="text-[11px] text-[#6B6D80]">Pagamento seguro via Stripe (modo de teste). {me?.email ? `Conta: ${me.email}` : ""}</p>
          </div>
        </DialogContent>
      </Dialog>

      {/* export progress */}
      <Dialog open={exporting !== null}>
        <DialogContent className="bg-[#11111A] border-[#24243A] max-w-md [&>button]:hidden" data-testid="studio-export-dialog">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Loader2 size={18} className="animate-spin text-[#D7FF2F]" /> Gerando seu vídeo...</DialogTitle>
            <DialogDescription className="text-[#A7A9B8]">Gravando os 15 segundos em 1080p. Mantenha esta aba aberta e visível.</DialogDescription>
          </DialogHeader>
          <Progress value={exporting || 0} className="h-2 bg-[#151524]" data-testid="studio-export-progress" />
          <div className="text-right font-mono text-xs text-[#A7A9B8]">{exporting || 0}%</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
