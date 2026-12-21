import { useEffect, useMemo, useRef, useState } from "react";
import { buildCfg, drawFrame, ensureFonts, SCENE_S } from "./engine";

const RATIO = { "16:9": "16 / 9", "9:16": "9 / 16", "1:1": "1 / 1", "4:5": "4 / 5" };
export const SCENE_MS = SCENE_S * 1000;

export function useImage(src) {
  const [img, setImg] = useState(null);
  useEffect(() => {
    if (!src) { setImg(null); return undefined; }
    let live = true;
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => live && setImg(i);
    i.onerror = () => live && setImg(null);
    i.src = src;
    return () => { live = false; };
  }, [src]);
  return img;
}

/* Canvas preview of a 15s video. Same renderer as the MP4 export. */
export function MotionPreview({ preview, type, headline, subheadline, brandColor, ctaText, refImage, image, edits, aspect = "16:9",
  playing = true, sceneIndex, onSceneChange, onTime, compact = false, rounded = true, className = "", testId = "motion-preview",
  watermark = false, showProgress }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const tRef = useRef(compact ? SCENE_S * 2 + 2.1 : 0);
  const sceneRef = useRef(-1);
  const visibleRef = useRef(true);
  const [fontsReady, setFontsReady] = useState(false);
  const loaded = useImage(typeof refImage === "string" ? refImage : null);
  const img = image || loaded;
  const kind = type || preview?.kind || (preview?.mockup === "device" ? "mockup" : preview?.mockup === "chart" ? "data" : preview?.style ? "text" : "template");
  const cfg = useMemo(() => buildCfg({ type: kind, preview: preview || {}, edits, headline, subheadline, ctaText, brandColor, image: img }),
    [kind, preview, edits, headline, subheadline, ctaText, brandColor, img]);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const cbRef = useRef({ onSceneChange, onTime });
  cbRef.current = { onSceneChange, onTime };
  const ui = showProgress ?? !compact;

  useEffect(() => { ensureFonts().then(() => setFontsReady(true)); }, []);

  // external seek
  useEffect(() => {
    if (sceneIndex == null) return;
    const cur = Math.floor(tRef.current / SCENE_S);
    if (cur !== sceneIndex) { tRef.current = sceneIndex * SCENE_S + 0.01; sceneRef.current = sceneIndex; }
  }, [sceneIndex]);

  useEffect(() => {
    const el = wrapRef.current, cv = canvasRef.current;
    if (!el || !cv) return undefined;
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2);
      const w = Math.max(1, Math.round(el.clientWidth * dpr)), h = Math.max(1, Math.round(el.clientHeight * dpr));
      const cap = compact ? 640 : 1600, k = Math.min(1, cap / Math.max(w, h));
      cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    };
    size();
    const ro = new ResizeObserver(() => { size(); paint(); });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visibleRef.current = e.isIntersecting; }, { rootMargin: "100px" });
    io.observe(el);
    function paint() {
      const ctx = cv.getContext("2d");
      const idx = drawFrame(ctx, cv.width, cv.height, tRef.current, cfgRef.current, { watermark, ui });
      if (idx !== sceneRef.current) { sceneRef.current = idx; cbRef.current.onSceneChange?.(idx); }
    }
    paint();
    let raf, last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (playing && visibleRef.current) {
        const total = cfgRef.current.scenes.length * SCENE_S;
        tRef.current = (tRef.current + dt) % total;
        cbRef.current.onTime?.(tRef.current);
        paint();
      }
      raf = requestAnimationFrame(loop);
    };
    if (playing) raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [playing, watermark, ui, compact, cfg, fontsReady]);

  return (
    <div ref={wrapRef} data-testid={testId} className={`relative w-full overflow-hidden ${rounded ? "rounded-2xl" : ""} ${className}`}
      style={{ aspectRatio: RATIO[aspect] || "16 / 9", background: cfg.pal.bg }}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-label={`Prévia: ${cfg.scenes[0]?.title || "vídeo"}`} role="img" />
    </div>
  );
}

export default MotionPreview;
