import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { toast } from "sonner";
import { Check, Download, ImagePlus, KeyRound, Loader2, Pause, Play, RotateCcw, ShoppingBag, Sparkles, Star, Trash2, Zap } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import MotionPreview from "@/components/motion/MotionPreview";
import ProductCard from "@/components/ProductCard";
import { useApp } from "@/context/AppContext";
import { API, blobErr, brl, downloadBlob, http, TYPE_LABEL, useAuthedHttp } from "@/lib/api";

const PRESETS = ["#D7FF2F", "#FF5A1F", "#2EE9C6", "#3DA9FF", "#FFD23F", "#FF3B5C", "#FFFFFF"];

export default function ProductPage() {
  const { slug } = useParams();
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const { isSignedIn } = useAuth();
  const authed = useAuthedHttp();
  const { addToCart, cart, me } = useApp();
  const [p, setP] = useState(null);
  const [err, setErr] = useState(null);
  const [access, setAccess] = useState(null);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [scene, setScene] = useState(0);
  const [aspect, setAspect] = useState("16:9");
  const [headline, setHeadline] = useState(sp.get("h") || "");
  const [sub, setSub] = useState(sp.get("s") || "");
  const [cta, setCta] = useState("");
  const [color, setColor] = useState("");
  const [refImage, setRefImage] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    setP(null); setErr(null); setScene(0);
    http.get(`/products/${slug}`).then(({ data }) => { setP(data); setAspect(data.aspects?.[0] || "16:9"); })
      .catch((e) => setErr(e?.response?.status === 404 ? "Item não encontrado" : "Falha ao carregar"));
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    if (!p || !isSignedIn) { setAccess(null); return; }
    authed("get", `/products/${p.id}/access`).then(({ data }) => setAccess(data)).catch(() => setAccess(null));
  }, [p, isSignedIn, authed, me]);

  useEffect(() => () => { if (refImage) URL.revokeObjectURL(refImage); }, [refImage]);

  const onScene = useCallback((i) => setScene(i), []);
  const scenes = p?.preview?.scenes || [];
  const inCart = p && cart.some((c) => c.id === p.id);

  const pickImage = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast.error("Escolha uma imagem (PNG, JPG ou WEBP)");
    if (refImage) URL.revokeObjectURL(refImage);
    setRefImage(URL.createObjectURL(f));
    toast.success("Referência aplicada no mockup");
  };
  const reset = () => { setHeadline(""); setSub(""); setCta(""); setColor(""); if (refImage) URL.revokeObjectURL(refImage); setRefImage(null); };

  const doDownload = async () => {
    setBusy(true);
    try { await downloadBlob(authed, p); toast.success("Download iniciado"); } catch (e) { toast.error(await blobErr(e)); } finally { setBusy(false); }
  };
  const buyNow = () => { if (!inCart) addToCart(p); navigate("/carrinho"); };

  if (err) return <div className="max-w-7xl mx-auto px-4 py-24 text-center" data-testid="product-error"><h1 className="text-3xl font-bold">{err}</h1><Link to="/explorar" className="text-[#D7FF2F] mt-4 inline-block">Voltar ao catálogo</Link></div>;
  if (!p) return <div className="max-w-7xl mx-auto px-4 py-10"><div className="aspect-video rounded-3xl bg-[#11111A] animate-pulse" /></div>;

  const isTool = p.type === "tool";
  const aspects = p.aspects?.length ? p.aspects : ["16:9"];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="product-page">
      <div className="text-xs text-[#A7A9B8] mb-4 flex gap-2">
        <Link to="/explorar" className="hover:text-white">Explorar</Link> / <Link to={`/explorar?category=${encodeURIComponent(p.category)}`} className="hover:text-white">{p.category}</Link>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="px-2 py-1 rounded-md text-[11px] font-mono uppercase tracking-wider bg-[#151524] border border-[#24243A]">{TYPE_LABEL[p.type]}</span>
            {p.featured && <span className="px-2 py-1 rounded-md text-[11px] font-mono uppercase bg-[#FF5A1F] text-white">Em alta</span>}
            {p.included_in_subscription && <span className="px-2 py-1 rounded-md text-[11px] font-mono uppercase bg-[#D7FF2F] text-[#0B0B10]">Incluso no Ilimitado</span>}
            {aspects.map((a) => <span key={a} className="px-2 py-1 rounded-md text-[11px] font-mono bg-[#11111A] border border-[#24243A]">{a}</span>)}
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight" data-testid="product-title">{p.title}</h1>
          <p className="text-[#A7A9B8] mt-2 max-w-2xl">{p.subtitle}</p>
          <div className="mt-3 flex items-center gap-4 text-sm text-[#A7A9B8]">
            <span className="inline-flex items-center gap-1"><Star size={14} className="text-[#FFD23F]" fill="#FFD23F" /> {p.rating}</span>
            <span>por <b className="text-white">{p.owner_name}</b></span>
            <span>{p.sales + p.downloads} usos</span>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-3xl p-2 sm:p-3 bg-[#11111A] border border-[#24243A]">
            <div className={`mx-auto ${aspect === "9:16" ? "max-w-[380px]" : aspect === "1:1" ? "max-w-[560px]" : ""}`}>
              <MotionPreview preview={p.preview} aspect={aspect} playing={playing} sceneIndex={scene} onSceneChange={onScene}
                headline={headline} subheadline={sub} ctaText={cta} brandColor={color} refImage={refImage} testId="product-preview-player" />
            </div>
            <div className="flex flex-wrap items-center gap-3 p-3">
              <button onClick={() => setPlaying((v) => !v)} data-testid="preview-play-toggle" className="btn-lift grid place-items-center h-10 w-10 rounded-xl bg-[#D7FF2F] text-[#0B0B10]">
                {playing ? <Pause size={18} /> : <Play size={18} />}
              </button>
              <div className="flex-1 min-w-[200px]">
                <Slider value={[scene]} min={0} max={Math.max(0, scenes.length - 1)} step={1} onValueChange={([v]) => { setScene(v); setPlaying(false); }} data-testid="preview-timeline-slider" />
                <div className="flex justify-between mt-2">
                  {scenes.map((s, i) => (
                    <button key={i} onClick={() => { setScene(i); setPlaying(false); }} data-testid={`preview-scene-${i}`}
                      className={`text-[11px] font-mono uppercase tracking-wider ${i === scene ? "text-[#D7FF2F]" : "text-[#6B6D80] hover:text-white"}`}>{s.label}</button>
                  ))}
                </div>
              </div>
              <Tabs value={aspect} onValueChange={setAspect}>
                <TabsList className="bg-[#151524]" data-testid="template-aspect-tabs">
                  {aspects.map((a) => <TabsTrigger key={a} value={a} data-testid={`aspect-tab-${a}`} className="font-mono text-xs">{a}</TabsTrigger>)}
                </TabsList>
              </Tabs>
            </div>
          </div>

          <Tabs defaultValue="cenas" className="rounded-3xl bg-[#11111A] border border-[#24243A] p-5">
            <TabsList className="bg-[#151524]">
              <TabsTrigger value="cenas" data-testid="product-tab-scenes">Narrativa</TabsTrigger>
              <TabsTrigger value="detalhes" data-testid="product-tab-details">Detalhes</TabsTrigger>
              {p.preview_video_id && <TabsTrigger value="video" data-testid="product-tab-video">Vídeo</TabsTrigger>}
            </TabsList>
            <TabsContent value="cenas" className="mt-5">
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {scenes.map((s, i) => (
                  <button key={i} onClick={() => { setScene(i); setPlaying(false); }} className={`text-left rounded-2xl p-4 border transition-colors ${i === scene ? "border-[#D7FF2F] bg-[#151524]" : "border-[#24243A] bg-[#0B0B10] hover:border-[#D7FF2F]/40"}`}>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#D7FF2F]">{String(i + 1).padStart(2, "0")} • {s.label}</div>
                    <div className="text-sm font-semibold mt-2 leading-snug">{i === 0 && headline ? headline : s.title}</div>
                    {s.text && <div className="text-xs text-[#A7A9B8] mt-1">{s.text}</div>}
                  </button>
                ))}
              </div>
            </TabsContent>
            <TabsContent value="detalhes" className="mt-5 space-y-5">
              <p className="text-sm text-[#A7A9B8] leading-relaxed whitespace-pre-line">{p.description}</p>
              <div className="grid sm:grid-cols-4 gap-3">
                {[["Duração", p.duration], ["Resolução", p.resolution], ["Software", (p.software || []).join(", ")], ["Formatos", aspects.join(", ")]].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-[#0B0B10] border border-[#24243A] p-3"><div className="text-[11px] text-[#6B6D80] font-mono uppercase">{k}</div><div className="text-sm font-medium mt-1">{v}</div></div>
                ))}
              </div>
              {p.tags?.length > 0 && <div className="flex flex-wrap gap-2">{p.tags.map((t) => <Link key={t} to={`/explorar?q=${encodeURIComponent(t)}`} className="text-xs px-2 py-1 rounded-md bg-[#151524] text-[#A7A9B8] hover:text-white">#{t}</Link>)}</div>}
            </TabsContent>
            {p.preview_video_id && (
              <TabsContent value="video" className="mt-5">
                <video src={`${API}/media/${p.preview_video_id}`} controls className="w-full rounded-2xl bg-black" data-testid="product-preview-video" />
              </TabsContent>
            )}
          </Tabs>

          {p.pack_items?.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold mb-4">Incluído neste pack ({p.pack_items.length})</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{p.pack_items.map((x, i) => <ProductCard key={x.id} product={x} index={i} />)}</div>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-3xl bg-[#11111A] border border-[#24243A] p-6 lg:sticky lg:top-20">
            <div className="flex items-baseline justify-between">
              <span className="font-display text-4xl font-bold" data-testid="product-price">{brl(p.price_cents)}</span>
              <span className="text-xs text-[#A7A9B8]">{isTool ? "acesso" : "licença comercial"}</span>
            </div>
            <div className="mt-5 space-y-2">
              {access?.can_download ? (
                <button onClick={doDownload} disabled={busy} data-testid="product-download-button"
                  className="btn-lift w-full h-12 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
                  {busy ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />} Baixar agora
                </button>
              ) : access?.delivery ? (
                <div className="rounded-xl p-4 bg-[#0B0B10] border border-[#2FE38C]/40 text-sm" data-testid="product-delivery-info">
                  <div className="flex items-center gap-2 font-semibold text-[#2FE38C] mb-1"><KeyRound size={16} /> Seu acesso</div>
                  <p className="text-[#A7A9B8] whitespace-pre-line">{access.delivery}</p>
                </div>
              ) : (
                <>
                  <button onClick={buyNow} data-testid="product-buy-now-button" className="btn-lift w-full h-12 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2 glow-lime">
                    <Zap size={18} /> {isTool ? "Comprar acesso" : "Comprar agora"}
                  </button>
                  <button onClick={() => addToCart(p)} disabled={inCart} data-testid="template-add-to-cart-button"
                    className="btn-lift w-full h-12 rounded-xl bg-[#151524] border border-[#24243A] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
                    {inCart ? <><Check size={18} /> No carrinho</> : <><ShoppingBag size={18} /> Adicionar ao carrinho</>}
                  </button>
                </>
              )}
              {access?.reason === "subscription" && <p className="text-xs text-[#2FE38C]">Liberado pela sua assinatura Ilimitada.</p>}
              {!access?.can_download && p.included_in_subscription && (
                <Link to="/precos" className="block text-center text-xs text-[#A7A9B8] hover:text-[#D7FF2F] pt-1" data-testid="product-subscribe-hint">ou baixe com o <b>Ilimitado</b> a partir de R$ 39,92/mês</Link>
              )}
              {p.in_packs?.length > 0 && !access?.can_download && (
                <div className="text-xs text-[#A7A9B8] pt-2">Também no {p.in_packs.map((x, i) => <span key={x.id}>{i > 0 && ", "}<Link to={`/template/${x.slug}`} className="text-[#D7FF2F] hover:underline">{x.title}</Link></span>)}</div>
              )}
            </div>
            <ul className="mt-6 space-y-2 border-t border-[#24243A] pt-5">
              {(p.includes || []).map((i) => <li key={i} className="flex gap-2 text-sm"><Check size={16} className="text-[#D7FF2F] shrink-0 mt-0.5" /> {i}</li>)}
              {p.files?.map((f) => <li key={f.id} className="flex gap-2 text-sm"><Check size={16} className="text-[#2EE9C6] shrink-0 mt-0.5" /> {f.name}</li>)}
            </ul>
          </div>

          {!isTool && (
            <div className="rounded-3xl bg-[#11111A] border border-[#24243A] p-6 space-y-4" data-testid="personalize-panel">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Personalize a prévia</h3>
                <button onClick={reset} className="text-xs text-[#A7A9B8] hover:text-white inline-flex items-center gap-1" data-testid="personalize-reset-button"><RotateCcw size={12} /> Resetar</button>
              </div>
              <label className="block">
                <span className="text-xs text-[#A7A9B8]">Título (cena de gancho)</span>
                <input value={headline} maxLength={70} onChange={(e) => { setHeadline(e.target.value); setScene(0); }} placeholder={scenes[0]?.title}
                  data-testid="template-personalize-headline-input" className="mt-1 w-full h-11 px-3 rounded-xl bg-[#0B0B10] border border-[#24243A] text-sm focus:outline-none focus:ring-2 focus:ring-[#D7FF2F]/60" />
              </label>
              <label className="block">
                <span className="text-xs text-[#A7A9B8]">Subtítulo</span>
                <textarea value={sub} maxLength={110} rows={2} onChange={(e) => { setSub(e.target.value); setScene(0); }} placeholder={scenes[0]?.text}
                  data-testid="template-personalize-subheadline-textarea" className="mt-1 w-full px-3 py-2 rounded-xl bg-[#0B0B10] border border-[#24243A] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#D7FF2F]/60" />
              </label>
              <label className="block">
                <span className="text-xs text-[#A7A9B8]">Texto do CTA</span>
                <input value={cta} maxLength={40} onChange={(e) => { setCta(e.target.value); setScene(Math.max(0, scenes.length - 1)); }} placeholder={scenes[scenes.length - 1]?.text || "Comece agora"}
                  data-testid="template-personalize-cta-input" className="mt-1 w-full h-11 px-3 rounded-xl bg-[#0B0B10] border border-[#24243A] text-sm focus:outline-none focus:ring-2 focus:ring-[#D7FF2F]/60" />
              </label>
              <div>
                <span className="text-xs text-[#A7A9B8]">Cor da marca</span>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {PRESETS.map((c) => (
                    <button key={c} onClick={() => setColor(c)} aria-label={c} data-testid={`brand-color-preset-${c.slice(1)}`}
                      className={`h-8 w-8 rounded-lg border-2 ${color === c ? "border-white" : "border-transparent"}`} style={{ background: c }} />
                  ))}
                  <input type="color" value={color || p.preview?.palette?.accent || "#D7FF2F"} onChange={(e) => setColor(e.target.value)}
                    data-testid="template-personalize-brand-color-input" className="h-8 w-10 rounded-lg bg-transparent cursor-pointer" />
                </div>
              </div>
              <div>
                <span className="text-xs text-[#A7A9B8]">Sua referência no mockup (print, logo, foto)</span>
                <input ref={fileRef} type="file" accept="image/*" onChange={pickImage} className="hidden" data-testid="template-personalize-reference-input" />
                <div className="mt-2 flex gap-2">
                  <button onClick={() => fileRef.current?.click()} data-testid="template-personalize-reference-button"
                    className="flex-1 h-11 rounded-xl border border-dashed border-[#24243A] hover:border-[#D7FF2F]/60 text-sm inline-flex items-center justify-center gap-2">
                    <ImagePlus size={16} /> {refImage ? "Trocar imagem" : "Enviar imagem"}
                  </button>
                  {refImage && <button onClick={() => { URL.revokeObjectURL(refImage); setRefImage(null); }} className="h-11 w-11 grid place-items-center rounded-xl bg-[#151524]" data-testid="template-personalize-reference-remove"><Trash2 size={16} /></button>}
                </div>
                <p className="text-[11px] text-[#6B6D80] mt-1">A imagem fica só no seu navegador.</p>
              </div>
              <Link to={`/roteiro-ia?template=${p.id}`} data-testid="product-ai-script-link"
                className="btn-lift w-full h-11 rounded-xl bg-[#2EE9C6] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2">
                <Sparkles size={16} /> Gerar roteiro com IA
              </Link>
            </div>
          )}
        </aside>
      </div>

      {p.related?.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-bold mb-5">Você também vai curtir</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">{p.related.map((x, i) => <ProductCard key={x.id} product={x} index={i} />)}</div>
        </section>
      )}
    </div>
  );
}
