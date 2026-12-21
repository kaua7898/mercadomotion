import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Check, Heart, MousePointer2, Search, Star, TrendingUp, Zap } from "lucide-react";

const EASE = [0.16, 1, 0.3, 1];
const ELASTIC = [0.34, 1.56, 0.64, 1];
const RATIO = { "16:9": "16 / 9", "9:16": "9 / 16", "1:1": "1 / 1", "4:5": "4 / 5" };

export const SCENE_MS = 3000;

function Words({ text, accent, variant, size, delay = 0 }) {
  const words = (text || "").split(" ").filter(Boolean);
  const upper = variant === "bold";
  return (
    <span style={{ display: "block", fontSize: size, lineHeight: 1.02, letterSpacing: "-0.035em",
      fontWeight: variant === "minimal" ? 600 : 700, textTransform: upper ? "uppercase" : "none" }}
      className="font-display">
      {words.map((w, i) => (
        <span key={`${w}-${i}`} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: "0.06em" }}>
          <motion.span
            style={{ display: "inline-block", color: i === words.length - 1 && variant !== "minimal" ? accent : undefined,
              background: variant === "bold" && i === 0 ? accent : undefined,
              ...(variant === "bold" && i === 0 ? { color: "#0B0B10", padding: "0 0.12em", borderRadius: "0.08em" } : {}) }}
            initial={{ y: "110%", rotate: 4, opacity: 0 }}
            animate={{ y: 0, rotate: 0, opacity: 1 }}
            transition={{ duration: 0.6, delay: delay + i * 0.07, ease: ELASTIC }}
          >
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </span>
  );
}

function Screen({ pal, refImage, kind, children }) {
  if (refImage) {
    return (
      <motion.img src={refImage} alt="Referência personalizada" initial={{ scale: 1.15 }} animate={{ scale: 1 }}
        transition={{ duration: 2.6, ease: EASE }} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
    );
  }
  return <div style={{ position: "absolute", inset: 0, background: pal.surface }}>{children}</div>;
}

function Bars({ pal, n = 7, h = "45%" }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: "4%", height: h }}>
      {Array.from({ length: n }).map((_, i) => (
        <motion.div key={i} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.2 + i * 0.08, duration: 0.7, ease: ELASTIC }}
          style={{ flex: 1, transformOrigin: "bottom", height: `${30 + ((i * 37) % 70)}%`, borderRadius: "3px 3px 0 0",
            background: i === n - 2 ? pal.accent : `${pal.text}22` }} />
      ))}
    </div>
  );
}

function Kpi({ pal, label, value, i }) {
  return (
    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 + i * 0.1, ease: EASE }}
      style={{ flex: 1, background: pal.bg, borderRadius: 8, padding: "6%", border: `1px solid ${pal.text}14` }}>
      <div style={{ fontSize: "0.55em", opacity: 0.6 }}>{label}</div>
      <div className="font-display" style={{ fontSize: "1.1em", fontWeight: 700, color: i === 0 ? pal.accent : pal.text }}>{value}</div>
    </motion.div>
  );
}

function DashboardMock({ pal, refImage, kind }) {
  return (
    <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 10", borderRadius: 12, overflow: "hidden",
      border: `1px solid ${pal.text}1f`, background: pal.surface, boxShadow: "0 30px 80px rgba(0,0,0,.55)" }}>
      <div style={{ display: "flex", gap: 4, padding: "2.5%", borderBottom: `1px solid ${pal.text}14` }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 6, height: 6, borderRadius: 9, background: `${pal.text}33` }} />)}
      </div>
      <div style={{ position: "absolute", inset: "12% 0 0 0" }}>
        <Screen pal={pal} refImage={refImage} kind={kind}>
          <div style={{ display: "flex", height: "100%" }}>
            <div style={{ width: "18%", borderRight: `1px solid ${pal.text}14`, padding: "4%" }}>
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} style={{ height: 6, borderRadius: 4, marginBottom: 8, width: i === 1 ? "90%" : "70%", background: i === 1 ? pal.accent : `${pal.text}1f` }} />
              ))}
            </div>
            <div style={{ flex: 1, padding: "4%", display: "flex", flexDirection: "column", gap: "6%", fontSize: "clamp(6px, 2.2cqw, 16px)" }}>
              <div style={{ display: "flex", gap: "4%" }}>
                <Kpi pal={pal} label="Receita" value="R$ 84k" i={0} />
                <Kpi pal={pal} label="Usuários" value="12.4k" i={1} />
                <Kpi pal={pal} label="Conversão" value="8,2%" i={2} />
              </div>
              <Bars pal={pal} />
            </div>
          </div>
        </Screen>
      </div>
    </div>
  );
}

function PhoneMock({ pal, refImage, kind }) {
  return (
    <motion.div animate={{ rotate: kind === "problem" ? -6 : 0, y: kind === "cta" ? -6 : 0 }} transition={{ duration: 0.8, ease: EASE }}
      style={{ position: "relative", height: "100%", aspectRatio: "9 / 19", maxWidth: "100%", borderRadius: "14% / 6.5%",
        border: `3px solid ${pal.text}30`, background: "#050507", padding: "3.5%", boxShadow: "0 30px 80px rgba(0,0,0,.6)" }}>
      <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: "11% / 5%", overflow: "hidden" }}>
        <Screen pal={pal} refImage={refImage}>
          <div style={{ padding: "14% 8% 8%", display: "flex", flexDirection: "column", gap: "5%", height: "100%", fontSize: "clamp(5px, 1.6cqw, 13px)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ width: "40%", height: 6, borderRadius: 4, background: `${pal.text}40` }} />
              <div style={{ width: 16, height: 16, borderRadius: 99, background: pal.accent }} />
            </div>
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2, ease: ELASTIC, duration: 0.7 }}
              style={{ borderRadius: 12, padding: "10%", background: pal.accent, color: "#0B0B10" }}>
              <div style={{ fontSize: "0.8em", opacity: 0.7 }}>Saldo</div>
              <div className="font-display" style={{ fontSize: "1.8em", fontWeight: 700 }}>R$ 12.480</div>
            </motion.div>
            {[0, 1, 2].map((i) => (
              <motion.div key={i} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.35 + i * 0.1, ease: EASE }}
                style={{ display: "flex", gap: "6%", alignItems: "center", padding: "6%", borderRadius: 10, background: `${pal.text}0d` }}>
                <div style={{ width: 18, height: 18, borderRadius: 6, background: i === 0 ? pal.accent2 : `${pal.text}26` }} />
                <div style={{ flex: 1 }}>
                  <div style={{ height: 5, borderRadius: 4, width: "70%", background: `${pal.text}40` }} />
                  <div style={{ height: 4, borderRadius: 4, width: "40%", marginTop: 4, background: `${pal.text}1f` }} />
                </div>
              </motion.div>
            ))}
          </div>
        </Screen>
        <AnimatePresence>
          {(kind === "solution" || kind === "features") && (
            <motion.div initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} transition={{ delay: 0.6, ease: ELASTIC }}
              style={{ position: "absolute", top: "5%", left: "6%", right: "6%", display: "flex", gap: 6, alignItems: "center",
                padding: "5%", borderRadius: 12, background: "rgba(20,20,30,.92)", color: "#fff", fontSize: "clamp(5px, 1.5cqw, 12px)" }}>
              <Bell size={12} color={pal.accent} /> <span>Novo pedido aprovado</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function BrowserMock({ pal, refImage, kind }) {
  return (
    <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 10", borderRadius: 12, overflow: "hidden",
      border: `1px solid ${pal.text}1f`, background: pal.surface, boxShadow: "0 30px 80px rgba(0,0,0,.55)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "2.2% 3%", borderBottom: `1px solid ${pal.text}14` }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 6, height: 6, borderRadius: 9, background: `${pal.text}33` }} />)}
        <div style={{ marginLeft: "4%", flex: 1, height: 10, borderRadius: 6, background: `${pal.text}12`, display: "flex", alignItems: "center", paddingLeft: 6 }}>
          <Search size={7} color={pal.text} style={{ opacity: 0.5 }} />
        </div>
      </div>
      <div style={{ position: "absolute", inset: "11% 0 0 0" }}>
        <Screen pal={pal} refImage={refImage}>
          <div style={{ padding: "6%", display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "6%", height: "100%" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "8%", justifyContent: "center" }}>
              <motion.div initial={{ width: 0 }} animate={{ width: "90%" }} transition={{ duration: 0.8, ease: EASE }} style={{ height: 10, borderRadius: 6, background: pal.text }} />
              <motion.div initial={{ width: 0 }} animate={{ width: "65%" }} transition={{ duration: 0.8, delay: 0.1, ease: EASE }} style={{ height: 10, borderRadius: 6, background: `${pal.text}66` }} />
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5, ease: ELASTIC }}
                style={{ width: "45%", height: 16, borderRadius: 8, background: pal.accent }} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8%" }}>
              {[0, 1, 2, 3].map((i) => (
                <motion.div key={i} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 + i * 0.08, ease: ELASTIC }}
                  style={{ borderRadius: 8, background: i === 1 ? pal.accent2 : `${pal.text}14` }} />
              ))}
            </div>
          </div>
        </Screen>
      </div>
      <motion.div initial={{ x: "10%", y: "90%" }} animate={{ x: kind === "cta" ? "30%" : "62%", y: kind === "cta" ? "62%" : "48%" }}
        transition={{ duration: 1.4, ease: EASE }} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
        <MousePointer2 size={18} fill="#fff" color="#0B0B10" />
      </motion.div>
    </div>
  );
}

function SocialMock({ pal, refImage, kind, title }) {
  return (
    <div style={{ position: "relative", height: "100%", aspectRatio: "9 / 16", maxWidth: "100%", borderRadius: 16, overflow: "hidden",
      background: pal.surface, border: `1px solid ${pal.text}1f`, boxShadow: "0 30px 80px rgba(0,0,0,.55)", fontSize: "clamp(5px, 1.6cqw, 13px)" }}>
      <Screen pal={pal} refImage={refImage}>
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 30% 30%, ${pal.accent}33, transparent 60%)` }} />
      </Screen>
      <div style={{ position: "absolute", top: "3%", left: "5%", right: "5%", height: 3, borderRadius: 3, background: "rgba(255,255,255,.2)" }}>
        <motion.div key={kind} initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: SCENE_MS / 1000, ease: "linear" }}
          style={{ height: "100%", borderRadius: 3, background: "#fff" }} />
      </div>
      <div style={{ position: "absolute", bottom: "18%", left: "6%", right: "18%" }}>
        {(title || "").split(" ").slice(0, 6).map((w, i) => (
          <motion.span key={`${w}${i}`} initial={{ opacity: 0.25 }} animate={{ opacity: 1, color: i % 3 === 1 ? pal.accent : "#fff" }}
            transition={{ delay: 0.15 + i * 0.18 }} className="font-display"
            style={{ fontWeight: 700, fontSize: "1.5em", marginRight: 4, textShadow: "0 2px 10px rgba(0,0,0,.6)", display: "inline-block" }}>
            {w}
          </motion.span>
        ))}
      </div>
      <div style={{ position: "absolute", right: "5%", bottom: "20%", display: "flex", flexDirection: "column", gap: 10, alignItems: "center", color: "#fff" }}>
        <motion.div animate={{ scale: [1, 1.35, 1] }} transition={{ repeat: Infinity, duration: 1.2 }}>
          <Heart size={16} fill={pal.accent} color={pal.accent} />
        </motion.div>
        <span style={{ fontSize: "0.8em" }}>48k</span>
      </div>
      <div style={{ position: "absolute", bottom: "6%", left: "6%", display: "flex", alignItems: "center", gap: 6, color: "#fff" }}>
        <div style={{ width: 18, height: 18, borderRadius: 99, background: pal.accent2 }} />
        <span style={{ fontSize: "0.85em", opacity: 0.9 }}>@suamarca</span>
      </div>
    </div>
  );
}

function ProductMock({ pal, refImage, kind }) {
  return (
    <div style={{ position: "relative", width: "100%", aspectRatio: "1 / 1", maxHeight: "100%", display: "grid", placeItems: "center" }}>
      <motion.div animate={{ rotate: [0, 8, 0], scale: [1, 1.04, 1] }} transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
        style={{ position: "absolute", width: "72%", aspectRatio: "1", borderRadius: "38% 62% 55% 45% / 45% 40% 60% 55%",
          background: `radial-gradient(circle at 35% 35%, ${pal.accent}, ${pal.accent2})`, opacity: 0.9 }} />
      <div style={{ position: "relative", width: "58%", aspectRatio: "1", borderRadius: 18, overflow: "hidden", boxShadow: "0 30px 70px rgba(0,0,0,.5)" }}>
        <Screen pal={pal} refImage={refImage}>
          <div style={{ position: "absolute", inset: "18%", borderRadius: "50%", background: `${pal.text}18`, border: `2px dashed ${pal.text}33` }} />
        </Screen>
      </div>
      <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: -8 }} transition={{ delay: 0.4, ease: ELASTIC, duration: 0.7 }}
        className="font-display" style={{ position: "absolute", top: "10%", right: "8%", padding: "3% 6%", borderRadius: 10, background: pal.accent,
          color: "#0B0B10", fontWeight: 800, fontSize: "clamp(8px, 3cqw, 22px)" }}>
        {kind === "problem" ? "ÚLTIMAS" : "-50%"}
      </motion.div>
      <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6, ease: EASE }}
        style={{ position: "absolute", bottom: "8%", left: "10%", padding: "3% 5%", borderRadius: 12, background: "rgba(10,10,16,.92)",
          color: "#fff", fontSize: "clamp(7px, 2.2cqw, 16px)", border: `1px solid ${pal.text}22` }}>
        <span style={{ textDecoration: "line-through", opacity: 0.5, marginRight: 6 }}>R$ 599</span>
        <b className="font-display" style={{ color: pal.accent }}>R$ 299</b>
      </motion.div>
    </div>
  );
}

function LogoMock({ pal }) {
  return (
    <div style={{ position: "relative", width: "60%", aspectRatio: "1", display: "grid", placeItems: "center" }}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ position: "absolute", inset: "30%", borderRadius: "50%", border: `2px solid ${pal.accent}`,
          animation: `mm-pulse-ring 2.4s ${i * 0.8}s infinite cubic-bezier(.16,1,.3,1)` }} />
      ))}
      <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ duration: 0.9, ease: ELASTIC }}
        style={{ width: "38%", aspectRatio: "1", borderRadius: "28%", background: pal.accent, display: "grid", placeItems: "center" }}>
        <Zap size={"45%"} color="#0B0B10" fill="#0B0B10" />
      </motion.div>
    </div>
  );
}

function CodeMock({ pal }) {
  const lines = ["app.beginUndoGroup('auto');", "layers.forEach(animate);", "applyBounce(0.05, 2.5);", "render(comp, '9x16');", "// pronto em 1 clique ✓"];
  return (
    <div style={{ width: "100%", aspectRatio: "16 / 10", borderRadius: 12, background: "#07070A", border: `1px solid ${pal.text}1f`,
      padding: "6%", fontSize: "clamp(6px, 2.1cqw, 15px)", boxShadow: "0 30px 80px rgba(0,0,0,.55)" }} className="font-mono">
      {lines.map((l, i) => (
        <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.22 }}
          style={{ color: i === 4 ? pal.accent : i % 2 ? pal.accent2 : pal.text, marginBottom: "3%", whiteSpace: "nowrap" }}>
          <span style={{ opacity: 0.35, marginRight: 10 }}>{i + 1}</span>{l}
        </motion.div>
      ))}
    </div>
  );
}

function FloatingChips({ pal, kind, scene }) {
  if (kind === "features") {
    const items = (scene.title || "").split("•").map((s) => s.trim()).filter(Boolean).slice(0, 3);
    const list = items.length > 1 ? items : ["Rápido", "Editável", "4K"];
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: "4%" }}>
        {list.map((t, i) => (
          <motion.span key={t} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 + i * 0.12, ease: ELASTIC }}
            style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "0.35em 0.7em", borderRadius: 99, fontSize: "clamp(6px, 1.8cqw, 14px)",
              background: `${pal.text}12`, border: `1px solid ${pal.text}22`, color: pal.text }}>
            <Check size={10} color={pal.accent} /> {t}
          </motion.span>
        ))}
      </div>
    );
  }
  if (kind === "cta") {
    return (
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: [1, 1.06, 1], opacity: 1 }}
        transition={{ scale: { repeat: Infinity, duration: 1.4, delay: 0.5 }, opacity: { delay: 0.3 } }}
        className="font-display" style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: "5%", padding: "0.6em 1.2em",
          borderRadius: 12, background: pal.accent, color: "#0B0B10", fontWeight: 700, fontSize: "clamp(7px, 2.1cqw, 18px)",
          boxShadow: `0 10px 40px ${pal.accent}55` }}>
        {scene.text || "Comece agora"} <TrendingUp size={12} />
      </motion.div>
    );
  }
  if (kind === "problem") {
    return (
      <div style={{ position: "relative", height: "2.4em", marginTop: "4%", fontSize: "clamp(6px, 1.8cqw, 14px)" }}>
        {["Planilhas", "Atrasos", "Retrabalho"].map((t, i) => (
          <motion.span key={t} initial={{ y: -30, opacity: 0, rotate: 0 }} animate={{ y: 0, opacity: 0.85, rotate: (i - 1) * 8 }}
            transition={{ delay: 0.2 + i * 0.15, ease: ELASTIC }}
            style={{ position: "absolute", left: `${i * 30}%`, padding: "0.3em 0.7em", borderRadius: 8, background: "#FF3B5C22",
              border: "1px solid #FF3B5C55", color: "#FF8FA3" }}>
            {t}
          </motion.span>
        ))}
      </div>
    );
  }
  return null;
}

export function MotionPreview({ preview, headline, subheadline, brandColor, ctaText, refImage, aspect = "16:9", playing = true,
  sceneIndex, onSceneChange, compact = false, rounded = true, className = "", testId = "motion-preview" }) {
  const scenes = useMemo(() => {
    const base = (preview?.scenes?.length ? preview.scenes : [{ kind: "hook", label: "Gancho", title: "Seu título aqui", text: "" }]).map((s) => ({ ...s }));
    if (headline) base[0].title = headline;
    if (subheadline) base[0].text = subheadline;
    if (ctaText && base.length) base[base.length - 1].text = ctaText;
    return base;
  }, [preview, headline, subheadline, ctaText]);

  const [internal, setInternal] = useState(compact ? 2 % scenes.length : 0);
  const idx = sceneIndex ?? internal;
  const idxRef = useRef(idx);
  idxRef.current = idx;

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      const next = (idxRef.current + 1) % scenes.length;
      if (onSceneChange) onSceneChange(next); else setInternal(next);
    }, SCENE_MS);
    return () => clearInterval(t);
  }, [playing, scenes.length, onSceneChange]);

  const pal = { bg: "#0B0B10", surface: "#151524", accent: "#D7FF2F", accent2: "#2EE9C6", text: "#F5F6FA", ...(preview?.palette || {}) };
  if (brandColor) pal.accent = brandColor;
  const variant = preview?.variant || "saas";
  const mockup = preview?.mockup || "dashboard";
  const scene = scenes[idx % scenes.length];
  const kind = scene.kind || "hook";
  const vertical = aspect === "9:16" || aspect === "4:5";
  const square = aspect === "1:1";
  const typeOnly = mockup === "type" || (mockup === "logo" && kind !== "hook" && kind !== "solution");
  const tall = mockup === "phone" || mockup === "social";

  const titleSize = typeOnly ? (vertical ? "9.5cqw" : "7.2cqw") : vertical ? "7.6cqw" : square ? "6.4cqw" : tall ? "5.2cqw" : "4.6cqw";

  const renderMock = () => {
    const props = { pal, refImage, kind, title: scene.title };
    switch (mockup) {
      case "phone": return <PhoneMock {...props} />;
      case "browser": return <BrowserMock {...props} />;
      case "social": return <SocialMock {...props} />;
      case "product": return <ProductMock {...props} />;
      case "logo": return <LogoMock {...props} />;
      case "code": return <CodeMock {...props} />;
      default: return <DashboardMock {...props} />;
    }
  };

  return (
    <div data-testid={testId} className={`mm-container relative w-full overflow-hidden ${rounded ? "rounded-2xl" : ""} ${className}`}
      style={{ aspectRatio: RATIO[aspect] || "16 / 9", background: pal.bg, color: pal.text }}>
      <div className="absolute inset-0" style={{ backgroundImage: `linear-gradient(${pal.text}0a 1px, transparent 1px), linear-gradient(90deg, ${pal.text}0a 1px, transparent 1px)`, backgroundSize: "8cqw 8cqw" }} />
      <motion.div className="absolute" animate={{ x: kind === "problem" ? "-10%" : "10%", opacity: kind === "problem" ? 0.35 : 0.7 }} transition={{ duration: 2 }}
        style={{ width: "70%", height: "70%", right: "-10%", top: "-20%", background: `radial-gradient(circle, ${pal.accent}33, transparent 65%)`, filter: "blur(10px)" }} />
      <AnimatePresence mode="wait">
        <motion.div key={`${idx}-${scene.title}`} className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.04, filter: "blur(6px)" }} animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, scale: 0.98, filter: "blur(4px)" }} transition={{ duration: 0.45, ease: EASE }}
          style={{ display: "flex", flexDirection: vertical || typeOnly ? "column" : "row", alignItems: typeOnly ? "flex-start" : "center",
            justifyContent: typeOnly ? "center" : "space-between", gap: "4%", padding: vertical ? "9% 7%" : "6% 6%" }}>
          <div style={{ flex: typeOnly ? "none" : vertical ? "none" : "1 1 46%", minWidth: 0, maxWidth: typeOnly ? "100%" : vertical ? "100%" : "52%" }}>
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="font-mono"
              style={{ fontSize: vertical ? "2.6cqw" : "1.5cqw", letterSpacing: "0.2em", textTransform: "uppercase", color: pal.accent, marginBottom: "2.5%",
                display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: "1.6em", height: 2, background: pal.accent, display: "inline-block" }} />
              {String(idx + 1).padStart(2, "0")} — {scene.label}
            </motion.div>
            <Words text={scene.title} accent={pal.accent} variant={variant} size={titleSize} />
            {scene.text && kind !== "cta" && (
              <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 0.72, y: 0 }} transition={{ delay: 0.45 }}
                style={{ marginTop: "3%", fontSize: vertical ? "3.4cqw" : "1.9cqw", lineHeight: 1.35 }}>
                {scene.text}
              </motion.p>
            )}
            <FloatingChips pal={pal} kind={kind} scene={scene} />
          </div>
          {!typeOnly && (
            <motion.div initial={{ opacity: 0, y: 30, rotateX: 12 }} animate={{ opacity: 1, y: 0, rotateX: 0, scale: kind === "solution" ? 1.04 : 1 }}
              transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
              style={{ flex: vertical ? "1 1 auto" : "1 1 50%", minHeight: 0, width: vertical ? "100%" : undefined, height: vertical ? "auto" : "100%",
                display: "flex", alignItems: "center", justifyContent: "center", perspective: 800,
                filter: kind === "problem" ? "saturate(.35) brightness(.8)" : "none" }}>
              <div style={{ width: tall ? "auto" : "100%", height: tall ? (vertical ? "92%" : "96%") : "auto", maxHeight: "100%", display: "flex", justifyContent: "center", alignItems: "center",
                ...(vertical && tall ? { height: "100%", aspectRatio: mockup === "phone" ? "9 / 19" : "9 / 16" } : {}) }}>
                {renderMock()}
              </div>
            </motion.div>
          )}
          {typeOnly && mockup === "type" && kind === "cta" && (
            <Star size={18} color={pal.accent} fill={pal.accent} style={{ position: "absolute", right: "8%", bottom: "10%" }} />
          )}
        </motion.div>
      </AnimatePresence>
      {!compact && (
        <div className="absolute bottom-0 left-0 right-0 flex gap-1 p-[1.6%]">
          {scenes.map((s, i) => (
            <div key={i} className="h-[3px] flex-1 rounded-full overflow-hidden" style={{ background: `${pal.text}22` }}>
              {i === idx && (
                <motion.div key={`${idx}-${playing}`} initial={{ width: playing ? 0 : "100%" }} animate={{ width: "100%" }}
                  transition={{ duration: playing ? SCENE_MS / 1000 : 0, ease: "linear" }} style={{ height: "100%", background: pal.accent }} />
              )}
              {i < idx && <div style={{ height: "100%", background: `${pal.text}66` }} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MotionPreview;
