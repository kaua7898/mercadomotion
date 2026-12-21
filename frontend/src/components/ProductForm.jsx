import { useRef, useState } from "react";
import { toast } from "sonner";
import { FileUp, Loader2, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import MotionPreview from "@/components/motion/MotionPreview";
import { errMsg, useAuthedHttp } from "@/lib/api";

const CATS = ["SaaS Promo", "App Showcase", "Tipografia Cinética", "Social Reels", "Anúncios & UGC", "E-commerce", "Logo Reveal", "YouTube", "Infográficos", "Fintech", "Imobiliário", "Infoprodutos", "Eventos", "Agências", "Elementos", "Plugins & Scripts", "Ferramentas Premium", "Mega Packs"];
const MOCKS = [["dashboard", "Dashboard"], ["phone", "Celular"], ["browser", "Navegador"], ["social", "Social/Reels"], ["product", "Produto"], ["type", "Só tipografia"], ["logo", "Logo"], ["code", "Código"]];
const VARS = [["saas", "SaaS Clean"], ["bold", "Creator Bold"], ["minimal", "Minimal Premium"], ["ecom", "E-commerce"]];
const LABELS = ["Gancho", "Problema", "Solução", "Benefícios", "CTA"];

export const emptyProduct = () => ({
  type: "template", title: "", subtitle: "", description: "", category: "SaaS Promo", tags: [], price_cents: 4900,
  aspects: ["16:9"], software: ["After Effects"], duration: "0:30", resolution: "4K", includes: [],
  preview: { variant: "saas", mockup: "dashboard", palette: { bg: "#0B0B10", surface: "#151524", accent: "#D7FF2F", accent2: "#2EE9C6", text: "#F5F6FA" },
    scenes: LABELS.map((l) => ({ label: l, title: "", text: "" })) },
  files: [], file_ids: [], preview_video_id: null, cover_id: null, pack_item_ids: [], featured: false, included_in_subscription: true, delivery: "",
});

export function toPayload(f) {
  let scenes = f.preview.scenes.filter((s) => s.title.trim()).map((s) => ({ label: s.label, title: s.title, text: s.text || "" }));
  if (!scenes.length) scenes = [{ label: "Gancho", title: f.title.trim(), text: f.subtitle || "" }];
  return {
    type: f.type, title: f.title, subtitle: f.subtitle, description: f.description, category: f.category,
    tags: f.tags, price_cents: Number(f.price_cents), aspects: f.aspects, software: f.software, duration: f.duration,
    resolution: f.resolution, includes: f.includes,
    preview: { ...f.preview, scenes },
    file_ids: (f.files || []).map((x) => x.id), preview_video_id: f.preview_video_id || null, cover_id: f.cover_id || null,
    pack_item_ids: f.pack_item_ids || [], featured: !!f.featured, included_in_subscription: !!f.included_in_subscription, delivery: f.delivery || null,
  };
}

const inputCls = "mt-1 w-full h-10 px-3 rounded-xl bg-[#0B0B10] border border-[#24243A] text-sm focus:outline-none focus:ring-2 focus:ring-[#D7FF2F]/60";

export default function ProductForm({ initial, isAdmin, onSubmit, submitLabel = "Enviar para aprovação" }) {
  const authed = useAuthedHttp();
  const [f, setF] = useState(() => {
    const base = { ...emptyProduct(), ...(initial || {}) };
    const sc = [...(base.preview?.scenes || [])];
    while (sc.length < 5) sc.push({ label: LABELS[sc.length], title: "", text: "" });
    return { ...base, preview: { ...emptyProduct().preview, ...base.preview, scenes: sc }, delivery: base.delivery || "" };
  });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(null);
  const refs = { project: useRef(null), preview: useRef(null), cover: useRef(null) };

  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const setPv = (k, v) => setF((x) => ({ ...x, preview: { ...x.preview, [k]: v } }));
  const setPal = (k, v) => setF((x) => ({ ...x, preview: { ...x.preview, palette: { ...x.preview.palette, [k]: v } } }));
  const setScene = (i, k, v) => setF((x) => { const s = [...x.preview.scenes]; s[i] = { ...s[i], [k]: v }; return { ...x, preview: { ...x.preview, scenes: s } }; });
  const toggleAspect = (a) => set("aspects", f.aspects.includes(a) ? f.aspects.filter((x) => x !== a) : [...f.aspects, a]);

  const upload = async (kind, file) => {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { toast.error("Arquivo muito grande (máx. 50 MB)"); return; }
    setUploading(kind);
    try {
      const fd = new FormData(); fd.append("file", file); fd.append("kind", kind);
      const { data } = await authed("post", "/uploads", fd);
      if (kind === "project") set("files", [...(f.files || []), { id: data.id, name: data.original_filename, size: data.size }]);
      if (kind === "preview") set("preview_video_id", data.id);
      if (kind === "cover") set("cover_id", data.id);
      toast.success("Arquivo enviado");
    } catch (e) { toast.error(errMsg(e)); } finally { setUploading(null); }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (f.title.trim().length < 3) return toast.error("Dê um título ao item");
    if (Number(f.price_cents) < 500) return toast.error("Preço mínimo: R$ 5,00");
    setBusy(true);
    try { await onSubmit(toPayload(f)); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  const types = isAdmin ? [["template", "Template"], ["pack", "Pack"], ["plugin", "Plugin/Script"], ["tool", "Ferramenta externa"]] : [["template", "Template"], ["pack", "Pack"], ["plugin", "Plugin/Script"]];

  return (
    <form onSubmit={submit} className="grid lg:grid-cols-2 gap-6" data-testid="product-form">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="text-xs text-[#A7A9B8]">Tipo</span>
            <Select value={f.type} onValueChange={(v) => set("type", v)}>
              <SelectTrigger className="mt-1 h-10 rounded-xl bg-[#0B0B10] border-[#24243A]" data-testid="product-form-type-select"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-[#11111A] border-[#24243A]">{types.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <span className="text-xs text-[#A7A9B8]">Categoria</span>
            <Select value={f.category} onValueChange={(v) => set("category", v)}>
              <SelectTrigger className="mt-1 h-10 rounded-xl bg-[#0B0B10] border-[#24243A]" data-testid="product-form-category-select"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-[#11111A] border-[#24243A] max-h-72">{CATS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <label className="block"><span className="text-xs text-[#A7A9B8]">Título</span><input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={80} className={inputCls} data-testid="product-form-title-input" /></label>
        <label className="block"><span className="text-xs text-[#A7A9B8]">Subtítulo</span><input value={f.subtitle} onChange={(e) => set("subtitle", e.target.value)} maxLength={160} className={inputCls} data-testid="product-form-subtitle-input" /></label>
        <label className="block"><span className="text-xs text-[#A7A9B8]">Descrição</span><textarea value={f.description} onChange={(e) => set("description", e.target.value)} rows={3} maxLength={3000} className={`${inputCls} h-auto py-2`} data-testid="product-form-description-input" /></label>
        <div className="grid grid-cols-3 gap-3">
          <label className="block"><span className="text-xs text-[#A7A9B8]">Preço (R$)</span><input type="number" min={5} step="0.01" value={(f.price_cents / 100).toString()} onChange={(e) => set("price_cents", Math.round(Number(e.target.value || 0) * 100))} className={inputCls} data-testid="product-form-price-input" /></label>
          <label className="block"><span className="text-xs text-[#A7A9B8]">Duração</span><input value={f.duration} onChange={(e) => set("duration", e.target.value)} className={inputCls} /></label>
          <label className="block"><span className="text-xs text-[#A7A9B8]">Resolução</span><input value={f.resolution} onChange={(e) => set("resolution", e.target.value)} className={inputCls} /></label>
        </div>
        <div>
          <span className="text-xs text-[#A7A9B8]">Formatos</span>
          <div className="mt-1 flex gap-2">{["16:9", "9:16", "1:1", "4:5"].map((a) => (
            <button type="button" key={a} onClick={() => toggleAspect(a)} data-testid={`product-form-aspect-${a}`}
              className={`h-9 px-3 rounded-lg font-mono text-xs border ${f.aspects.includes(a) ? "bg-[#D7FF2F] text-[#0B0B10] border-transparent" : "bg-[#0B0B10] border-[#24243A]"}`}>{a}</button>
          ))}</div>
        </div>
        <label className="block"><span className="text-xs text-[#A7A9B8]">Tags (separadas por vírgula)</span><input value={f.tags.join(", ")} onChange={(e) => set("tags", e.target.value.split(",").map((t) => t.trim()).filter(Boolean))} className={inputCls} /></label>
        <label className="block"><span className="text-xs text-[#A7A9B8]">O que inclui (um por linha)</span><textarea value={f.includes.join("\n")} onChange={(e) => set("includes", e.target.value.split("\n"))} rows={3} className={`${inputCls} h-auto py-2`} /></label>

        <div className="rounded-2xl border border-[#24243A] p-4 space-y-3">
          <div className="text-sm font-semibold">Arquivos</div>
          {[["project", "Arquivo do projeto (.zip, .aep, .mogrt, .jsx...)"], ["preview", "Vídeo de prévia (.mp4, opcional)"], ["cover", "Capa (imagem, opcional)"]].map(([k, l]) => (
            <div key={k}>
              <input ref={refs[k]} type="file" className="hidden" onChange={(e) => { upload(k, e.target.files?.[0]); e.target.value = ""; }} data-testid={`product-form-upload-${k}-input`} />
              <button type="button" onClick={() => refs[k].current?.click()} disabled={!!uploading} data-testid={`product-form-upload-${k}-button`}
                className="w-full h-10 rounded-xl border border-dashed border-[#24243A] hover:border-[#D7FF2F]/60 text-sm inline-flex items-center justify-center gap-2">
                {uploading === k ? <Loader2 size={14} className="animate-spin" /> : <FileUp size={14} />} {l}
                {k === "preview" && f.preview_video_id && <span className="text-[#2FE38C]">✓</span>}
                {k === "cover" && f.cover_id && <span className="text-[#2FE38C]">✓</span>}
              </button>
            </div>
          ))}
          {(f.files || []).map((x) => (
            <div key={x.id} className="flex items-center justify-between text-xs bg-[#0B0B10] rounded-lg px-3 py-2">
              <span className="truncate">{x.name} • {(x.size / 1024 / 1024).toFixed(1)} MB</span>
              <button type="button" onClick={() => set("files", f.files.filter((y) => y.id !== x.id))}><X size={14} /></button>
            </div>
          ))}
        </div>

        {isAdmin && (
          <div className="rounded-2xl border border-[#24243A] p-4 space-y-3">
            <label className="flex items-center justify-between text-sm">Destaque na home <Switch checked={f.featured} onCheckedChange={(v) => set("featured", v)} data-testid="product-form-featured-switch" /></label>
            <label className="flex items-center justify-between text-sm">Incluso na assinatura <Switch checked={f.included_in_subscription} onCheckedChange={(v) => set("included_in_subscription", v)} data-testid="product-form-subscription-switch" /></label>
            {f.type === "tool" && (
              <label className="block"><span className="text-xs text-[#A7A9B8]">Instruções de acesso (visível só para compradores)</span>
                <textarea value={f.delivery} onChange={(e) => set("delivery", e.target.value)} rows={3} className={`${inputCls} h-auto py-2`} data-testid="product-form-delivery-input" /></label>
            )}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl p-2 bg-[#0B0B10] border border-[#24243A]">
          <MotionPreview preview={{ ...f.preview, scenes: toPayload(f).preview.scenes.map((s, i) => ({ ...s, title: s.title || "Seu título aqui", kind: ["hook", "problem", "solution", "features", "cta"][Math.min(i, 4)] })) }} aspect={f.aspects[0] || "16:9"} testId="product-form-live-preview" />
          <p className="text-[11px] text-[#6B6D80] p-2">Prévia ao vivo do seu template no player do marketplace.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="text-xs text-[#A7A9B8]">Mockup</span>
            <Select value={f.preview.mockup} onValueChange={(v) => setPv("mockup", v)}>
              <SelectTrigger className="mt-1 h-10 rounded-xl bg-[#0B0B10] border-[#24243A]" data-testid="product-form-mockup-select"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-[#11111A] border-[#24243A]">{MOCKS.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <span className="text-xs text-[#A7A9B8]">Estilo</span>
            <Select value={f.preview.variant} onValueChange={(v) => setPv("variant", v)}>
              <SelectTrigger className="mt-1 h-10 rounded-xl bg-[#0B0B10] border-[#24243A]" data-testid="product-form-variant-select"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-[#11111A] border-[#24243A]">{VARS.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          {[["bg", "Fundo"], ["surface", "Superfície"], ["accent", "Destaque"], ["accent2", "Destaque 2"], ["text", "Texto"]].map(([k, l]) => (
            <label key={k} className="text-[11px] text-[#A7A9B8] flex flex-col items-center gap-1">
              <input type="color" value={f.preview.palette[k]} onChange={(e) => setPal(k, e.target.value)} className="h-9 w-12 rounded-lg bg-transparent cursor-pointer" data-testid={`product-form-color-${k}`} />{l}
            </label>
          ))}
        </div>
        <div className="space-y-2">
          <div className="text-sm font-semibold">Narrativa (cenas)</div>
          {f.preview.scenes.map((s, i) => (
            <div key={i} className="grid grid-cols-[90px_1fr_1fr] gap-2 items-center">
              <span className="font-mono text-[10px] uppercase text-[#D7FF2F]">{String(i + 1).padStart(2, "0")} {s.label}</span>
              <input value={s.title} maxLength={80} onChange={(e) => setScene(i, "title", e.target.value)} placeholder="Texto na tela" className={`${inputCls} mt-0`} data-testid={`product-form-scene-${i}-title`} />
              <input value={s.text} maxLength={120} onChange={(e) => setScene(i, "text", e.target.value)} placeholder="Apoio" className={`${inputCls} mt-0`} data-testid={`product-form-scene-${i}-text`} />
            </div>
          ))}
        </div>
        <button type="submit" disabled={busy || !!uploading} data-testid="creator-submit-template-button"
          className="btn-lift w-full h-12 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
          {busy && <Loader2 size={18} className="animate-spin" />} {submitLabel}
        </button>
      </div>
    </form>
  );
}
