/* mercadomotion.ai — canvas video engine v3 (premium). One renderer for catalog previews, Mercado Estúdio and MP4 export.
   15s = 5 scenes x 3s. drawFrame(ctx, W, H, t, cfg) is a pure function of time — everything moves continuously. */

export const SCENE_S = 3;
export const TOTAL_S = 15;
export const FPS = 30;
export const DIMS = { "9:16": [1080, 1920], "1:1": [1080, 1080], "16:9": [1920, 1080] };
const FD = "'Space Grotesk', 'Figtree', sans-serif";
const FM = "'IBM Plex Mono', monospace";
const FB = "'Figtree', sans-serif";
const LABELS = ["Gancho", "Problema", "Solução", "Benefícios", "CTA", "Extra"];
const KINDS = ["hook", "problem", "solution", "features", "cta", "cta"];
const KIND_ICON = { hook: "flame", problem: "alert", solution: "zap", features: "star", cta: "arrow" };
const DARK = "#0B0B10";

const c01 = (x) => Math.max(0, Math.min(1, x));
const eOut = (x) => 1 - Math.pow(1 - c01(x), 3);
const eIn = (x) => Math.pow(c01(x), 3);
const eIO = (x) => { x = c01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const eBack = (x) => { x = c01(x); const a = 1.9, b = a + 1; return 1 + b * Math.pow(x - 1, 3) + a * Math.pow(x - 1, 2); };
const lerp = (a, b, p) => a + (b - a) * p;
const fmt = (v) => Math.round(v).toLocaleString("pt-BR");

export function rgba(hex, a = 1) {
  let h = String(hex || "#000000").replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function lum(hex) {
  const h = String(hex || "#000").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16) || 0;
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}
const onAccent = (pal) => (lum(pal.accent) > 0.55 ? DARK : "#FFFFFF");

function font(ctx, weight, size, family = FD, track = -0.025) {
  ctx.font = `${weight} ${size}px ${family}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${(size * track).toFixed(2)}px`;
}
function resetTrack(ctx) { if ("letterSpacing" in ctx) ctx.letterSpacing = "0px"; }

function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fillRR(ctx, x, y, w, h, r, fill) { rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); }

/* ---------------- vector icons (lucide geometry) ---------------- */
const ICONS = {
  check: { p: ["M20 6 9 17l-5-5"] },
  heart: { p: ["M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"], fill: true },
  star: { p: ["M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"], fill: true },
  bell: { p: ["M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9", "M10.3 21a1.94 1.94 0 0 0 3.4 0"] },
  trend: { p: ["M22 7 13.5 15.5 8.5 10.5 2 17", "M16 7h6v6"] },
  play: { p: ["M6 3l14 9-14 9V3z"], fill: true },
  cart: { p: ["M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"], c: [[8, 21, 1], [19, 21, 1]] },
  zap: { p: ["M13 2 3 14h9l-1 8 10-12h-9l1-8z"], fill: true },
  flame: { p: ["M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"], fill: true },
  alert: { p: ["m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z", "M12 9v4", "M12 17h.01"] },
  arrow: { p: ["M5 12h14", "m12 5 7 7-7 7"] },
  eye: { p: ["M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"], c: [[12, 12, 3]] },
  send: { p: ["m22 2-7 20-4-9-9-4Z", "M22 2 11 13"] },
  msg: { p: ["M7.9 20A9 9 0 1 0 4 16.1L2 22Z"] },
  clock: { p: ["M12 6v6l4 2"], c: [[12, 12, 10]] },
  x: { p: ["M18 6 6 18", "m6 6 12 12"] },
  quote: { p: ["M3 21c3 0 7-1 7-8V5c0-1.25-.76-2.02-2-2H4c-1.25 0-2 .75-2 1.97V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .01-1 1.03V20c0 1 0 1 1 1z", "M15 21c3 0 7-1 7-8V5c0-1.25-.76-2.02-2-2h-4c-1.25 0-2 .75-2 1.97V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"], fill: true },
  chart: { p: ["M3 3v18h18", "M18 17V9", "M13 17V5", "M8 17v-3"] },
  users: { p: ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M22 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"], c: [[9, 7, 4]] },
};
const P2D = {};
function icon(ctx, name, x, y, size, color, { lw = 2.4, filled } = {}) {
  const ic = ICONS[name] || ICONS.zap;
  if (!P2D[name]) P2D[name] = ic.p.map((d) => new Path2D(d));
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.strokeStyle = color; ctx.fillStyle = color;
  P2D[name].forEach((p, i) => { if ((filled ?? ic.fill) && i === 0) ctx.fill(p); else ctx.stroke(p); });
  (ic.c || []).forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(a, b, r, 0, Math.PI * 2); if (r <= 1.2) ctx.fill(); else ctx.stroke(); });
  ctx.restore();
}
// circular badge that pops + continuous pulse ring
function badge(ctx, name, cx, cy, r, pal, p, t, { color, bg } = {}) {
  if (p <= 0.01) return;
  const s = eBack(p);
  const ring = (t * 0.9) % 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath(); ctx.arc(0, 0, r * (1 + ring * 0.9), 0, Math.PI * 2);
  ctx.strokeStyle = rgba(bg || pal.accent, (1 - ring) * 0.45 * c01(p)); ctx.lineWidth = r * 0.08; ctx.stroke();
  ctx.scale(s, s); ctx.rotate((1 - s) * -0.9 + Math.sin(t * 2.2) * 0.06);
  ctx.shadowColor = rgba(bg || pal.accent, 0.55); ctx.shadowBlur = r * 0.9;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = bg || pal.accent; ctx.fill();
  ctx.shadowColor = "transparent";
  icon(ctx, name, 0, 0, r * 1.05, color || onAccent({ accent: bg || pal.accent }), { lw: 2.6 });
  ctx.restore();
}
// glass floating card (notifications, stats) with bob
function floatCard(ctx, x, y, w, h, pal, { ic = "bell", title, value, p = 1, t = 0, phase = 0, accent }) {
  if (p <= 0.01) return;
  font(ctx, 700, h * 0.3, FD, -0.01);
  const need = h * 1.35 + Math.max(ctx.measureText(value || "").width, ctx.measureText(title || "").width * 0.75);
  resetTrack(ctx);
  if (need > w) w = need;
  const CW = ctx.canvas ? ctx.canvas.width : x + w;
  if (x + w > CW * 0.97) x = Math.max(CW * 0.03, CW * 0.97 - w);
  const bob = Math.sin(t * 1.7 + phase) * h * 0.09;
  const s = eBack(p);
  ctx.save();
  ctx.globalAlpha *= c01(p * 1.6);
  ctx.translate(x + w / 2, y + h / 2 + bob);
  ctx.rotate(Math.sin(t * 1.1 + phase) * 0.025);
  ctx.scale(s, s);
  ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = h * 0.6; ctx.shadowOffsetY = h * 0.15;
  fillRR(ctx, -w / 2, -h / 2, w, h, h * 0.28, rgba("#12121C", 0.94));
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = rgba("#FFFFFF", 0.12); ctx.lineWidth = Math.max(1, h * 0.02); rr(ctx, -w / 2, -h / 2, w, h, h * 0.28); ctx.stroke();
  const a = accent || pal.accent;
  ctx.beginPath(); ctx.arc(-w / 2 + h * 0.5, 0, h * 0.3, 0, Math.PI * 2); ctx.fillStyle = a; ctx.fill();
  icon(ctx, ic, -w / 2 + h * 0.5, 0, h * 0.32, onAccent({ accent: a }), { lw: 2.8 });
  font(ctx, 500, h * 0.22, FB, 0); ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillText(title || "", -w / 2 + h * 0.95, -h * 0.04);
  font(ctx, 700, h * 0.3, FD, -0.01); ctx.fillStyle = "#FFFFFF"; ctx.fillText(value || "", -w / 2 + h * 0.95, h * 0.3);
  resetTrack(ctx);
  ctx.restore();
}

function zapLogo(ctx, x, y, s, color) { icon(ctx, "zap", x + s / 2, y + s / 2, s, color); }
function brand(ctx, x, y, h, pal, color) {
  fillRR(ctx, x, y, h, h, h * 0.28, pal.accent);
  zapLogo(ctx, x + h * 0.18, y + h * 0.18, h * 0.64, onAccent(pal));
  font(ctx, 700, h * 0.62, FD, -0.02);
  ctx.textBaseline = "middle";
  ctx.fillStyle = color || pal.text;
  const w1 = ctx.measureText("mercadomotion").width;
  ctx.fillText("mercadomotion", x + h * 1.3, y + h * 0.53);
  ctx.fillStyle = pal.accent; ctx.fillText(".ai", x + h * 1.3 + w1, y + h * 0.53);
  ctx.textBaseline = "alphabetic"; resetTrack(ctx);
}
function cover(ctx, img, x, y, w, h, drift = 0) {
  const r = Math.max(w / img.width, h / img.height) * (1.04 + drift * 0.04);
  const iw = img.width * r, ih = img.height * r;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2 - drift * h * 0.02, iw, ih);
}

/* ---------------- text ---------------- */
const BULLET = /^[•·|]$/;
function tokens(text) {
  const out = [];
  String(text || "").split(/\s+/).filter(Boolean).forEach((w) => {
    if (BULLET.test(w)) { if (out.length) out[out.length - 1] += " " + w; } else out.push(w);
  });
  if (out.length) out[out.length - 1] = out[out.length - 1].replace(/\s[•·|]$/, "");
  return out;
}
function wrap(ctx, text, maxW) {
  const ws = tokens(text);
  const space = ctx.measureText(" ").width;
  const lines = [];
  let cur = [], cw = 0;
  const push = () => {
    const last = cur[cur.length - 1];
    if (last && /\s[•·|]$/.test(last.w)) {
      const nw = last.w.replace(/\s[•·|]$/, ""), nwid = ctx.measureText(nw).width;
      cw -= last.width - nwid; cur[cur.length - 1] = { w: nw, width: nwid };
    }
    lines.push({ words: cur, width: cw }); cur = []; cw = 0;
  };
  ws.forEach((w) => {
    const ww = ctx.measureText(w).width;
    const bare = ctx.measureText(w.replace(/\s[•·|]$/, "")).width;
    if (cur.length && cw + space + bare > maxW) push();
    cur.push({ w, width: ww });
    cw += (cur.length > 1 ? space : 0) + ww;
  });
  if (cur.length) push();
  return { lines, space };
}
function fitSize(ctx, text, maxW, size, maxLines, family = FD, weight = 700) {
  let s = size;
  for (let i = 0; i < 16; i++) {
    font(ctx, weight, s, family);
    const { lines } = wrap(ctx, text, maxW);
    const longest = Math.max(0, ...tokens(text).map((w) => ctx.measureText(w.replace(/\s[•·|]$/, "")).width));
    if (lines.length <= maxLines && longest <= maxW) return s;
    s *= 0.92;
  }
  return s;
}

// Big masked word reveal + accent word glow + animated highlight/underline
function headline(ctx, o) {
  const { text, x, y, maxW, lt, t, pal, align = "left", upper = false, maxLines = 3, mode = "underline" } = o;
  const txt = upper ? String(text || "").toUpperCase() : String(text || "");
  const size = fitSize(ctx, txt, maxW, o.size, maxLines);
  font(ctx, 700, size);
  const { lines, space } = wrap(ctx, txt, maxW);
  const total = lines.reduce((n, l) => n + l.words.length, 0);
  const lh = size * 1.0;
  let k = 0;
  lines.forEach((line, li) => {
    const base = y + size * 0.84 + li * lh;
    let cx = align === "center" ? x + (maxW - line.width) / 2 : x;
    line.words.forEach((wd, wi) => {
      const d = 0.08 + k * 0.075;
      const p = eBack((lt - d) / 0.5);
      const a = c01((lt - d) / 0.18);
      const accent = k === total - 1 || (total > 4 && k === total - 2 && wd.w.length > 3);
      ctx.save();
      ctx.beginPath(); ctx.rect(cx - size * 0.2, base - size * 1.0, wd.width + size * 0.4, size * 1.3); ctx.clip();
      const dy = (1 - p) * size * 1.05;
      if (mode === "box" && k === 0) {
        const bw = (wd.width + size * 0.24) * eOut((lt - 0.05) / 0.4);
        fillRR(ctx, cx - size * 0.12, base - size * 0.8, bw, size * 0.98, size * 0.12, pal.accent);
        ctx.fillStyle = rgba(onAccent(pal), a);
      } else ctx.fillStyle = rgba(accent ? pal.accent : pal.text, a);
      if (accent) { ctx.shadowColor = rgba(pal.accent, 0.55); ctx.shadowBlur = size * 0.35; }
      const pulse = accent ? 1 + 0.025 * Math.sin(t * 4) * c01((lt - d - 0.5) / 0.3) : 1;
      ctx.translate(cx, base + dy); ctx.scale(pulse, pulse);
      ctx.fillText(wd.w, 0, 0);
      ctx.restore();
      if (accent && mode === "underline" && li === lines.length - 1 && wi === line.words.length - 1) {
        const up = eOut((lt - d - 0.25) / 0.45);
        ctx.save(); ctx.strokeStyle = pal.accent; ctx.lineWidth = size * 0.075; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(cx, base + size * 0.16);
        ctx.quadraticCurveTo(cx + wd.width * 0.5 * up, base + size * (0.16 + 0.07 * up), cx + wd.width * up, base + size * 0.12);
        if (up > 0.01) ctx.stroke(); ctx.restore();
      }
      cx += wd.width + space; k += 1;
    });
  });
  resetTrack(ctx);
  return { height: lines.length * lh + size * 0.1, size, lines: lines.length };
}
function para(ctx, text, x, y, maxW, size, color, align = "left", family = FB, weight = 600) {
  font(ctx, weight, size, family, -0.005);
  const { lines } = wrap(ctx, text, maxW);
  ctx.fillStyle = color;
  lines.slice(0, 3).forEach((l, i) => {
    const s = l.words.map((w) => w.w).join(" ");
    ctx.fillText(s, align === "center" ? x + (maxW - l.width) / 2 : x, y + size + i * size * 1.3);
  });
  resetTrack(ctx);
  return Math.min(3, lines.length) * size * 1.3;
}

/* ---------------- background, camera, transitions ---------------- */
const GRAIN = new WeakMap();
function grain(ctx) {
  if (GRAIN.has(ctx)) return GRAIN.get(ctx);
  let pat = null;
  try {
    const c = document.createElement("canvas"); c.width = c.height = 140;
    const g = c.getContext("2d"), im = g.createImageData(140, 140);
    for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); pat = ctx.createPattern(c, "repeat");
  } catch { pat = null; }
  GRAIN.set(ctx, pat);
  return pat;
}
function background(ctx, W, H, pal, t, idx) {
  ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, W, H);
  const M = Math.max(W, H);
  [[pal.accent, 0.22, 0.8, 0.15, 0.5], [pal.accent2 || pal.accent, 0.16, 0.12, 0.85, 0.37], [pal.accent, 0.08, 0.5, 0.55, 0.23]].forEach(([c, a, bx, by, sp], i) => {
    const gx = W * (bx + 0.12 * Math.sin(t * sp + i * 2)), gy = H * (by + 0.1 * Math.cos(t * sp * 0.8 + i));
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, M * 0.55);
    g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  });
  // drifting dot grid
  const gs = Math.min(W, H) * 0.06, off = (t * gs * 0.35) % gs;
  ctx.fillStyle = rgba(pal.text, 0.07);
  for (let x = -gs + off; x < W + gs; x += gs) for (let y = -gs + off * 0.6; y < H + gs; y += gs) ctx.fillRect(x, y, 2, 2);
  // particles
  for (let i = 0; i < 22; i++) {
    const sp = 0.03 + ((i * 37) % 11) / 160;
    const px = ((i * 137.5) % 100) / 100 * W + Math.sin(t * 0.8 + i) * W * 0.01;
    const py = H - (((t * sp + i * 0.137) % 1.1) * H * 1.05);
    const r = Math.min(W, H) * (0.002 + ((i * 7) % 5) * 0.0011);
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = rgba(i % 3 ? pal.text : pal.accent, 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(t * 3 + i)));
    ctx.fill();
  }
  // light sweep each scene
  const lt = t - idx * SCENE_S, sw = c01((lt - 0.4) / 1.2);
  if (sw > 0 && sw < 1) {
    const sx = lerp(-W * 0.5, W * 1.5, eIO(sw));
    const g = ctx.createLinearGradient(sx - W * 0.25, 0, sx + W * 0.25, H);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,0.05)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
}
function finish(ctx, W, H) {
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  const pat = grain(ctx);
  if (pat) { ctx.save(); ctx.globalAlpha = 0.045; ctx.globalCompositeOperation = "overlay"; ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}
function wipe(ctx, W, H, pal, lt, idx, n) {
  const out = idx < n - 1 ? c01((lt - 2.72) / 0.28) : 0;
  const inn = idx > 0 ? 1 - c01(lt / 0.3) : 0;
  const draw = (x, col) => {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + W * 1.25, 0); ctx.lineTo(x + W * 1.25 - W * 0.25, H); ctx.lineTo(x - W * 0.25, H); ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
  };
  if (out > 0) { draw(lerp(-W * 1.6, -W * 0.05, eIn(out)), pal.accent2 || pal.accent); draw(lerp(-W * 1.75, -W * 0.02, eIn(Math.max(0, out - 0.12) / 0.88)), pal.accent); }
  if (inn > 0) { const q = 1 - inn; draw(lerp(-W * 0.02, W * 1.3, eOut(q)), pal.accent); draw(lerp(-W * 0.05, W * 1.4, eOut(Math.max(0, q - 0.15) / 0.85)), pal.accent2 || pal.accent); }
}

function layout(W, H, type) {
  const land = W / H > 1.25, square = !land && W / H > 0.8;
  if (type === "mockup") {
    if (land) return { land, square, text: { x: W * 0.06, y: H * 0.5, w: W * 0.36 }, mock: { x: W * 0.44, y: H * 0.07, w: W * 0.51, h: H * 0.86 } };
    if (square) return { land, square, text: { x: W * 0.07, y: H * 0.07, w: W * 0.86 }, mock: { x: W * 0.06, y: H * 0.36, w: W * 0.88, h: H * 0.6 } };
    return { land, square, text: { x: W * 0.07, y: H * 0.07, w: W * 0.86 }, mock: { x: W * 0.04, y: H * 0.31, w: W * 0.92, h: H * 0.66 } };
  }
  if (land) return { land, square, text: { x: W * 0.06, y: H * 0.5, w: W * 0.44 }, mock: { x: W * 0.53, y: H * 0.1, w: W * 0.43, h: H * 0.8 } };
  if (square) return { land, square, text: { x: W * 0.07, y: H * 0.07, w: W * 0.86 }, mock: { x: W * 0.12, y: H * 0.5, w: W * 0.76, h: H * 0.45 } };
  return { land, square, text: { x: W * 0.07, y: H * 0.08, w: W * 0.86 }, mock: { x: W * 0.07, y: H * 0.47, w: W * 0.86, h: H * 0.47 } };
}
function fitBox(box, ratio) {
  let w = box.w, h = w / ratio;
  if (h > box.h) { h = box.h; w = h * ratio; }
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

/* ---------------- narrative text block ---------------- */
function textBlock(ctx, L, W, H, pal, lt, t, scene, idx, variant, typeOnly, scale = 1) {
  const u = Math.min(W, H) / 100;
  const tb = typeOnly ? { x: W * 0.07, y: H * 0.5, w: W * 0.86 } : L.text;
  const base = typeOnly ? (L.land ? H * 0.17 : W * 0.15) : L.land ? H * 0.118 : L.square ? W * 0.105 : W * 0.125;
  const tsize = base * scale;
  const lsize = L.land ? u * 2.3 : u * 3;
  const upper = variant === "bold";
  const chips = String(scene.title).split("•").map((s) => s.trim()).filter(Boolean);
  const isChips = scene.kind === "features" && chips.length > 1;
  const titleTxt = upper ? String(scene.title).toUpperCase() : String(scene.title);
  const fs = fitSize(ctx, titleTxt, tb.w, tsize, typeOnly ? 4 : 3);
  font(ctx, 700, fs);
  const nLines = isChips ? Math.min(3, chips.length) * 0.9 : wrap(ctx, titleTxt, tb.w).lines.length;
  const sub = scene.text && scene.kind !== "cta" ? (L.land ? u * 3.4 : u * 4.2) * Math.min(1, scale + 0.1) : 0;
  const estH = lsize * 2.6 + (isChips ? nLines * fs * 0.9 : nLines * fs) + (sub ? sub * 1.6 : 0) + (scene.kind === "cta" ? u * 13 : 0);
  let y = L.land || typeOnly ? tb.y - estH / 2 : tb.y;
  // label row with animated icon badge
  const la = eOut(lt / 0.35);
  const br = lsize * 1.05;
  badge(ctx, KIND_ICON[scene.kind] || "zap", tb.x + br, y + br * 0.75, br, pal, c01(lt / 0.45), t);
  ctx.globalAlpha = la;
  font(ctx, 600, lsize, FM, 0.12);
  ctx.fillStyle = pal.accent;
  ctx.fillText(`${String(idx + 1).padStart(2, "0")} — ${String(scene.label || LABELS[idx] || "").toUpperCase()}`, tb.x + br * 2.6 + (1 - la) * -30, y + br * 0.75 + lsize * 0.36);
  resetTrack(ctx); ctx.globalAlpha = 1;
  y += br * 2.3;
  if (isChips) {
    const cs = fs * 0.5;
    chips.slice(0, 3).forEach((c, i) => {
      const p = eBack((lt - 0.15 - i * 0.14) / 0.5);
      font(ctx, 700, cs, FD, -0.01);
      const cw = ctx.measureText(c).width + cs * 2.9, ch = cs * 1.9;
      const cy = y + i * ch * 1.18;
      ctx.save(); ctx.globalAlpha = c01(p); ctx.translate(tb.x + (1 - p) * -W * 0.08, cy);
      ctx.translate(0, Math.sin(t * 2 + i) * cs * 0.05);
      fillRR(ctx, 0, 0, cw, ch, ch / 2, i === 1 ? pal.accent : rgba(pal.text, 0.1));
      ctx.strokeStyle = rgba(pal.text, 0.18); ctx.lineWidth = 2; rr(ctx, 0, 0, cw, ch, ch / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(ch / 2, ch / 2, ch * 0.3, 0, Math.PI * 2); ctx.fillStyle = i === 1 ? DARK : pal.accent; ctx.fill();
      icon(ctx, "check", ch / 2, ch / 2, ch * 0.34, i === 1 ? pal.accent : onAccent(pal), { lw: 3.4 });
      ctx.fillStyle = i === 1 ? onAccent(pal) : pal.text; ctx.fillText(c, ch * 1.0, ch * 0.66);
      resetTrack(ctx); ctx.restore();
    });
    y += Math.min(3, chips.length) * cs * 1.9 * 1.18;
  } else {
    const r = headline(ctx, { text: scene.title, x: tb.x, y, maxW: tb.w, size: fs, lt, t, pal, upper, maxLines: typeOnly ? 4 : 3, mode: variant === "bold" ? "box" : "underline" });
    y += r.height + u * 1.4;
  }
  if (sub) {
    const sa = c01((lt - 0.5) / 0.35);
    ctx.save(); ctx.translate((1 - eOut(sa)) * -W * 0.03, 0);
    y += para(ctx, scene.text, tb.x, y, tb.w, sub, rgba(pal.text, 0.78 * sa)) + u;
    ctx.restore();
  }
  if (scene.kind === "cta") {
    const bs = (L.land ? u * 3.8 : u * 4.8) * Math.min(1, scale + 0.15);
    font(ctx, 700, bs, FD, -0.01);
    const label = scene.text || "Comece agora";
    const bw = ctx.measureText(label).width + bs * 4.2, bh = bs * 2.5;
    const p = eBack((lt - 0.3) / 0.45), pulse = 1 + 0.045 * Math.sin(lt * 6);
    const bx = tb.x, by = y + u * 2;
    ctx.save(); ctx.globalAlpha = c01(p * 1.4); ctx.translate(bx + bw / 2, by + bh / 2); ctx.scale(p * pulse, p * pulse);
    ctx.shadowColor = rgba(pal.accent, 0.7); ctx.shadowBlur = bs * 2.4;
    fillRR(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2, pal.accent);
    ctx.shadowColor = "transparent";
    ctx.fillStyle = onAccent(pal); ctx.fillText(label, -bw / 2 + bs * 1.3, bs * 0.36);
    icon(ctx, "arrow", bw / 2 - bs * 1.4 + Math.sin(lt * 7) * bs * 0.18, 0, bs * 1.1, onAccent(pal), { lw: 3 });
    resetTrack(ctx); ctx.restore();
    // cursor taps the button
    const cp = eIO((lt - 0.5) / 0.9);
    const mx = lerp(bx + bw * 1.5, bx + bw * 0.72, cp), my = lerp(by + bh * 2.6, by + bh * 0.62, cp);
    const click = c01((lt - 1.45) / 0.5);
    if (click > 0 && click < 1) { ctx.beginPath(); ctx.arc(mx, my, bh * 0.25 + click * bh * 0.9, 0, Math.PI * 2); ctx.strokeStyle = rgba("#FFFFFF", 0.6 * (1 - click)); ctx.lineWidth = 3; ctx.stroke(); }
    cursor(ctx, mx, my, bh * 0.5, c01((lt - 0.4) / 0.3));
    y = by + bh;
  }
  return y;
}
// portrait: pull the visual up under the text so there is no dead gap
function fillBelow(L, H, box, textBottom, u) {
  if (L.land || L.square) return box;
  const bottom = box.y + box.h;
  const top = Math.max(H * 0.28, Math.min(box.y, textBottom + u * 5));
  return { ...box, y: top, h: bottom - top };
}
function cursor(ctx, x, y, s, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, s); ctx.lineTo(s * 0.28, s * 0.74); ctx.lineTo(s * 0.48, s * 1.12); ctx.lineTo(s * 0.62, s * 1.05); ctx.lineTo(s * 0.43, s * 0.68); ctx.lineTo(s * 0.75, s * 0.68); ctx.closePath();
  ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = s * 0.3; ctx.fillStyle = "#FFFFFF"; ctx.fill();
  ctx.shadowColor = "transparent"; ctx.strokeStyle = DARK; ctx.lineWidth = Math.max(1.5, s * 0.05); ctx.stroke(); ctx.restore();
}

/* ---------------- screen UI (shared by mocks and devices) ---------------- */
function kpi(ctx, x, y, w, h, pal, label, value, hi, ic) {
  fillRR(ctx, x, y, w, h, h * 0.16, hi ? rgba(pal.accent, 0.14) : rgba(pal.text, 0.06));
  ctx.strokeStyle = hi ? rgba(pal.accent, 0.6) : rgba(pal.text, 0.1); ctx.lineWidth = Math.max(1, h * 0.02); rr(ctx, x, y, w, h, h * 0.16); ctx.stroke();
  if (ic) icon(ctx, ic, x + w - h * 0.28, y + h * 0.3, h * 0.24, hi ? pal.accent : rgba(pal.text, 0.5));
  font(ctx, 500, h * 0.2, FB, 0); ctx.fillStyle = rgba(pal.text, 0.6); ctx.fillText(label, x + w * 0.09, y + h * 0.36);
  font(ctx, 700, h * 0.34, FD, -0.02); ctx.fillStyle = hi ? pal.accent : pal.text; ctx.fillText(value, x + w * 0.09, y + h * 0.8);
  resetTrack(ctx);
}
function liveBars(ctx, x, y, w, h, pal, t, grow, n = 8, hiIdx = -2) {
  const gap = w * 0.035, bw = (w - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    const g = eBack((grow - i * 0.05) / 0.6);
    const v = 0.35 + 0.45 * (((i * 37) % 70) / 70) + 0.12 * Math.sin(t * 2.2 + i * 0.9);
    const bh = h * Math.min(1, v) * Math.max(0, g);
    const hi = i === (hiIdx < -1 ? n - 2 : hiIdx);
    if (hi) { ctx.shadowColor = rgba(pal.accent, 0.6); ctx.shadowBlur = bw; }
    fillRR(ctx, x + i * (bw + gap), y + h - bh, bw, bh, bw * 0.22, hi ? pal.accent : rgba(pal.text, 0.18));
    ctx.shadowColor = "transparent";
  }
}
function screenUI(ctx, s, pal, t, idx, scene, img) {
  ctx.save(); rr(ctx, s.x, s.y, s.w, s.h, s.r ?? Math.min(s.w, s.h) * 0.04); ctx.clip();
  const g = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h); g.addColorStop(0, pal.surface || "#151524"); g.addColorStop(1, pal.bg);
  ctx.fillStyle = g; ctx.fillRect(s.x, s.y, s.w, s.h);
  if (img) { cover(ctx, img, s.x, s.y, s.w, s.h, 0.5 + 0.5 * Math.sin(t * 0.4)); ctx.restore(); return; }
  const lt = t - idx * SCENE_S, u = Math.min(s.w, s.h), pad = u * 0.07;
  const portrait = s.h > s.w * 1.1;
  if (s.billboard) {
    const bg = ctx.createLinearGradient(s.x, s.y, s.x + s.w, s.y + s.h); bg.addColorStop(0, pal.bg); bg.addColorStop(1, rgba(pal.accent, 0.35));
    ctx.fillStyle = bg; ctx.fillRect(s.x, s.y, s.w, s.h);
    brand(ctx, s.x + pad, s.y + pad, s.h * 0.1, pal);
    headline(ctx, { text: scene?.title || "Sua marca aqui", x: s.x + pad, y: s.y + s.h * 0.3, maxW: s.w * 0.62, size: s.h * 0.2, lt, t, pal, upper: true, maxLines: 2 });
    badge(ctx, "zap", s.x + s.w * 0.83, s.y + s.h * 0.5, s.h * 0.2, pal, c01(lt / 0.6), t);
    ctx.fillStyle = pal.accent; ctx.fillRect(s.x, s.y + s.h * 0.86, s.w, s.h * 0.14);
    font(ctx, 700, s.h * 0.065, FM, 0.08); ctx.fillStyle = onAccent(pal);
    const tick = "VÍDEOS DE 15s  •  EDITE  •  BAIXE EM MP4  •  ", tw = ctx.measureText(tick).width;
    for (let k = -1; k < 4; k++) ctx.fillText(tick, s.x - ((t * s.w * 0.12) % tw) + k * tw, s.y + s.h * 0.955);
    resetTrack(ctx); ctx.restore(); return;
  }
  brand(ctx, s.x + pad, s.y + pad * 0.9, u * (portrait ? 0.075 : 0.065), pal);
  if (portrait) {
    const cw = s.w - pad * 2;
    const q = eOut((lt - 0.1) / 0.8);
    const hy = s.y + s.h * 0.15;
    const hg = ctx.createLinearGradient(s.x, hy, s.x + cw, hy + s.h * 0.2); hg.addColorStop(0, pal.accent); hg.addColorStop(1, pal.accent2 || pal.accent);
    fillRR(ctx, s.x + pad, hy, cw, s.h * 0.2, u * 0.07, hg);
    ctx.fillStyle = rgba(onAccent(pal), 0.7); font(ctx, 600, u * 0.058, FB, 0); ctx.fillText("Views esta semana", s.x + pad * 2, hy + s.h * 0.055);
    ctx.fillStyle = onAccent(pal); font(ctx, 700, u * 0.15, FD); ctx.fillText(`+${fmt(312 * q + (q >= 1 ? Math.floor(t * 3) % 9 : 0))}%`, s.x + pad * 2, hy + s.h * 0.15);
    icon(ctx, "trend", s.x + pad + cw - u * 0.12, hy + s.h * 0.07, u * 0.1, onAccent(pal), { lw: 3 });
    // scrolling feed
    const rowH = s.h * 0.105, top = s.y + s.h * 0.39, scroll = (t * rowH * 0.45) % rowH;
    ctx.save(); ctx.beginPath(); ctx.rect(s.x, top, s.w, s.h * 0.4); ctx.clip();
    const names = [["play", "Reels lançamento", "1,2 mi"], ["chart", "Gráfico de vendas", "98 mil"], ["heart", "Mockup do app", "45 mil"], ["star", "Depoimento", "12 mil"], ["msg", "Legenda karaokê", "88 mil"]];
    for (let i = 0; i < 6; i++) {
      const [ic, n, v] = names[(i + Math.floor(t * 0.45)) % names.length];
      const ry = top + i * rowH - scroll;
      fillRR(ctx, s.x + pad, ry, cw, rowH * 0.86, u * 0.045, rgba(pal.text, 0.07));
      ctx.beginPath(); ctx.arc(s.x + pad + rowH * 0.45, ry + rowH * 0.43, rowH * 0.27, 0, Math.PI * 2); ctx.fillStyle = i % 2 ? rgba(pal.accent2 || pal.accent, 0.9) : pal.accent; ctx.fill();
      icon(ctx, ic, s.x + pad + rowH * 0.45, ry + rowH * 0.43, rowH * 0.26, DARK, { lw: 3 });
      font(ctx, 600, u * 0.055, FB, 0); ctx.fillStyle = pal.text; ctx.fillText(n, s.x + pad + rowH * 0.9, ry + rowH * 0.38);
      font(ctx, 500, u * 0.045, FM, 0); ctx.fillStyle = rgba(pal.text, 0.5); ctx.fillText(`${v} views`, s.x + pad + rowH * 0.9, ry + rowH * 0.64);
    }
    ctx.restore();
    liveBars(ctx, s.x + pad, s.y + s.h * 0.8, cw, s.h * 0.065, pal, t, lt, 10);
    const pb = 1 + 0.03 * Math.sin(t * 5);
    ctx.save(); ctx.translate(s.x + s.w / 2, s.y + s.h * 0.925); ctx.scale(pb, pb);
    fillRR(ctx, -cw / 2, -s.h * 0.035, cw, s.h * 0.07, s.h * 0.035, pal.accent);
    ctx.fillStyle = onAccent(pal); font(ctx, 700, u * 0.06, FD, 0); ctx.textAlign = "center"; ctx.fillText("Criar vídeo", 0, u * 0.02); ctx.textAlign = "left";
    ctx.restore(); resetTrack(ctx);
  } else {
    const sb = s.w * 0.19, top = s.h * 0.2;
    ctx.fillStyle = rgba(pal.text, 0.035); ctx.fillRect(s.x, s.y + top, sb, s.h - top);
    ["chart", "play", "users", "star", "send"].forEach((ic, i) => {
      const yy = s.y + top + s.h * (0.08 + i * 0.13), act = i === idx % 5;
      if (act) fillRR(ctx, s.x + sb * 0.1, yy - s.h * 0.045, sb * 0.8, s.h * 0.09, s.h * 0.03, rgba(pal.accent, 0.15));
      icon(ctx, ic, s.x + sb * 0.25, yy, s.h * 0.05, act ? pal.accent : rgba(pal.text, 0.45));
      fillRR(ctx, s.x + sb * 0.4, yy - s.h * 0.012, sb * 0.42, s.h * 0.024, s.h * 0.012, act ? pal.accent : rgba(pal.text, 0.15));
    });
    const cx = s.x + sb + pad * 0.6, cw = s.w - sb - pad * 1.2, kw = (cw - pad * 0.6) / 3;
    const cnt = eOut((lt - 0.1) / 1.0);
    [["Vídeos", fmt(1284 * cnt), "play"], ["Views", `${(2.4 * cnt).toFixed(1).replace(".", ",")}M`, "eye"], ["Retenção", `${fmt(91 * cnt)}%`, "trend"]].forEach(([l, v, ic], i) => {
      const q = eBack((lt - 0.1 - i * 0.1) / 0.5);
      ctx.save(); ctx.globalAlpha = c01(q); ctx.translate(0, (1 - q) * u * 0.06);
      kpi(ctx, cx + i * (kw + pad * 0.3), s.y + top, kw, s.h * 0.2, pal, l, v, i === idx % 3, ic);
      ctx.restore();
    });
    const chY = s.y + top + s.h * 0.27, chH = s.h * 0.44;
    liveBars(ctx, cx, chY, cw * 0.6, chH, pal, t, lt, 9);
    // live line over bars
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) { const xx = cx + (cw * 0.6 * i) / 30, yy = chY + chH * (0.55 - 0.3 * (i / 30) + 0.08 * Math.sin(t * 2 + i * 0.5)); if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
    ctx.strokeStyle = pal.accent2 || pal.accent; ctx.lineWidth = Math.max(2, s.h * 0.008); ctx.stroke();
    fillRR(ctx, cx + cw * 0.65, chY, cw * 0.35, chH, u * 0.04, rgba(pal.text, 0.06));
    const dcx = cx + cw * 0.825, dcy = chY + chH * 0.48, dr = Math.min(cw * 0.12, chH * 0.3);
    ctx.lineWidth = dr * 0.28; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(dcx, dcy, dr, 0, Math.PI * 2); ctx.strokeStyle = rgba(pal.text, 0.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(dcx, dcy, dr, -Math.PI / 2 + t * 0.6, -Math.PI / 2 + t * 0.6 + Math.PI * 1.5 * eOut(lt / 1.2)); ctx.strokeStyle = pal.accent; ctx.stroke(); ctx.lineCap = "butt";
    font(ctx, 700, dr * 0.55, FD, 0); ctx.fillStyle = pal.text; ctx.textAlign = "center"; ctx.fillText("91%", dcx, dcy + dr * 0.2); ctx.textAlign = "left";
    const pb = 1 + 0.03 * Math.sin(t * 5);
    ctx.save(); ctx.translate(cx + cw * 0.16, s.y + s.h * 0.88); ctx.scale(pb, pb);
    fillRR(ctx, -cw * 0.16, -s.h * 0.04, cw * 0.32, s.h * 0.08, s.h * 0.04, pal.accent);
    ctx.fillStyle = onAccent(pal); font(ctx, 700, s.h * 0.042, FD, 0); ctx.fillText("Exportar MP4", -cw * 0.12, s.h * 0.014);
    ctx.restore(); resetTrack(ctx);
    cursor(ctx, cx + cw * lerp(0.9, 0.22, eIO(((t * 0.35) % 1))), s.y + s.h * lerp(0.4, 0.86, eIO(((t * 0.35) % 1))), s.h * 0.08);
  }
  // notification toast
  const np = eBack((lt - 0.55) / 0.5) * (1 - eOut((lt - 2.5) / 0.3));
  if (np > 0.01) {
    const nw = portrait ? s.w * 0.88 : s.w * 0.42, nh = u * (portrait ? 0.14 : 0.12);
    const nx = s.x + (s.w - nw) / 2 + (portrait ? 0 : s.w * 0.22), ny = s.y + pad * 0.35 + (np - 1) * nh * 1.4;
    ctx.save(); ctx.globalAlpha = c01(np);
    ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = nh * 0.5;
    fillRR(ctx, nx, ny, nw, nh, nh * 0.3, "rgba(18,18,28,.97)"); ctx.shadowColor = "transparent";
    ctx.beginPath(); ctx.arc(nx + nh * 0.5, ny + nh / 2, nh * 0.28, 0, Math.PI * 2); ctx.fillStyle = pal.accent; ctx.fill();
    icon(ctx, ["check", "zap", "trend", "bell", "send"][idx % 5], nx + nh * 0.5, ny + nh / 2, nh * 0.3, onAccent(pal), { lw: 3 });
    ctx.fillStyle = "#fff"; font(ctx, 700, nh * 0.27, FB, 0);
    ctx.fillText(["Vídeo exportado em 1080p", "Prompt aplicado no Estúdio", "+1.200 views agora", "Novo seguidor", "Pronto para postar"][idx % 5], nx + nh, ny + nh * 0.6);
    resetTrack(ctx); ctx.restore();
  }
  ctx.restore();
}

/* ---------------- narrative mocks ---------------- */
function withFloat(ctx, box, t, fn, amp = 0.012) {
  ctx.save();
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  ctx.translate(cx, cy + Math.sin(t * 1.3) * box.h * amp); ctx.rotate(Math.sin(t * 0.7) * 0.012); ctx.translate(-cx, -cy);
  fn(); ctx.restore();
}
function framePanel(ctx, r, pal, browser) {
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = r.w * 0.1; ctx.shadowOffsetY = r.w * 0.04;
  fillRR(ctx, r.x, r.y, r.w, r.h, r.w * 0.03, "#101019"); ctx.restore();
  ctx.strokeStyle = rgba("#FFFFFF", 0.1); ctx.lineWidth = 2; rr(ctx, r.x, r.y, r.w, r.h, r.w * 0.03); ctx.stroke();
  const top = r.h * 0.09;
  ["#FF5F57", "#FEBC2E", "#28C840"].forEach((c, i) => { ctx.beginPath(); ctx.arc(r.x + r.w * (0.035 + i * 0.028), r.y + top / 2, r.w * 0.008, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); });
  if (browser) { fillRR(ctx, r.x + r.w * 0.16, r.y + top * 0.25, r.w * 0.55, top * 0.5, top * 0.25, rgba("#FFFFFF", 0.07)); font(ctx, 500, top * 0.3, FM, 0); ctx.fillStyle = rgba("#FFFFFF", 0.5); ctx.fillText("mercadomotion.ai", r.x + r.w * 0.19, r.y + top * 0.6); resetTrack(ctx); }
  return { x: r.x + r.w * 0.012, y: r.y + top, w: r.w * 0.976, h: r.h - top - r.w * 0.012, r: r.w * 0.02 };
}
function mockScreen(ctx, box, pal, t, idx, scene, img, browser) {
  const r = fitBox(box, 16 / 10.5);
  withFloat(ctx, r, t, () => { const s = framePanel(ctx, r, pal, browser); screenUI(ctx, s, pal, t, idx, scene, img); });
  const lt = t - idx * SCENE_S, ch = r.h * 0.17;
  floatCard(ctx, r.x - r.w * 0.08, r.y + r.h * 0.62, r.w * 0.42, ch, pal, { ic: "trend", title: "Vendas hoje", value: `+${fmt(128 * eOut(lt / 1.2))}%`, p: c01((lt - 0.5) / 0.5), t, phase: 1 });
  floatCard(ctx, r.x + r.w * 0.66, r.y - ch * 0.45, r.w * 0.4, ch, pal, { ic: "star", title: "Avaliação", value: "4,9 ★★★★★", p: c01((lt - 0.75) / 0.5), t, phase: 2.4, accent: pal.accent2 });
}
function phoneBody(ctx, r, pal, t, idx, scene, img) {
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,.65)"; ctx.shadowBlur = r.w * 0.3; ctx.shadowOffsetY = r.w * 0.1;
  fillRR(ctx, r.x, r.y, r.w, r.h, r.w * 0.17, "#07070A"); ctx.restore();
  const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h); g.addColorStop(0, rgba("#FFFFFF", 0.35)); g.addColorStop(0.5, rgba("#FFFFFF", 0.05)); g.addColorStop(1, rgba("#FFFFFF", 0.25));
  ctx.strokeStyle = g; ctx.lineWidth = Math.max(2, r.w * 0.014); rr(ctx, r.x, r.y, r.w, r.h, r.w * 0.17); ctx.stroke();
  const s = { x: r.x + r.w * 0.045, y: r.y + r.w * 0.045, w: r.w * 0.91, h: r.h - r.w * 0.09, r: r.w * 0.13 };
  screenUI(ctx, s, pal, t, idx, scene, img);
  fillRR(ctx, r.x + r.w * 0.36, r.y + r.w * 0.075, r.w * 0.28, r.w * 0.075, r.w * 0.04, "#07070A");
  glare(ctx, s, t);
}
function glare(ctx, s, t) {
  ctx.save(); rr(ctx, s.x, s.y, s.w, s.h, s.r ?? 8); ctx.clip();
  const gx = s.x + s.w * (((t * 0.18) % 1.6) - 0.3);
  const g = ctx.createLinearGradient(gx - s.w * 0.3, s.y, gx + s.w * 0.3, s.y + s.h * 0.5);
  g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,0.09)"); g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(s.x, s.y, s.w, s.h); ctx.restore();
}
function mockPhone(ctx, box, pal, t, idx, scene, img) {
  const r = fitBox({ x: box.x, y: box.y, w: box.w, h: box.h }, 9 / 19);
  const lt = t - idx * SCENE_S;
  ctx.save();
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  ctx.translate(cx, cy + Math.sin(t * 1.3) * r.h * 0.015); ctx.rotate(-0.06 + Math.sin(t * 0.8) * 0.035); ctx.translate(-cx, -cy);
  phoneBody(ctx, r, pal, t, idx, scene, img);
  ctx.restore();
  const ch = r.w * 0.3;
  floatCard(ctx, r.x - r.w * 0.55, r.y + r.h * 0.2, r.w * 1.05, ch, pal, { ic: "heart", title: "Curtidas", value: fmt(12480 * eOut(lt / 1.4)), p: c01((lt - 0.4) / 0.5), t, phase: 0.5 });
  floatCard(ctx, r.x + r.w * 0.55, r.y + r.h * 0.66, r.w * 1.0, ch, pal, { ic: "check", title: "Pedido", value: "Aprovado", p: c01((lt - 0.7) / 0.5), t, phase: 2, accent: pal.accent2 });
}
function mockSocial(ctx, box, pal, t, idx, scene, img) {
  const r = fitBox(box, 9 / 16), lt = t - idx * SCENE_S;
  withFloat(ctx, r, t, () => {
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = r.w * 0.25; fillRR(ctx, r.x, r.y, r.w, r.h, r.w * 0.08, pal.surface || "#151524"); ctx.restore();
    ctx.save(); rr(ctx, r.x, r.y, r.w, r.h, r.w * 0.08); ctx.clip();
    if (img) cover(ctx, img, r.x, r.y, r.w, r.h, 0.5 + 0.5 * Math.sin(t * 0.5));
    else {
      const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h); g.addColorStop(0, rgba(pal.accent, 0.45)); g.addColorStop(1, rgba(pal.accent2 || pal.accent, 0.2));
      ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
      badge(ctx, "play", r.x + r.w / 2, r.y + r.h * 0.4, r.w * 0.14, pal, 1, t, { bg: "#FFFFFF", color: DARK });
    }
    const sh = ctx.createLinearGradient(0, r.y + r.h * 0.5, 0, r.y + r.h); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.7)");
    ctx.fillStyle = sh; ctx.fillRect(r.x, r.y, r.w, r.h);
    fillRR(ctx, r.x + r.w * 0.05, r.y + r.h * 0.03, r.w * 0.9, r.h * 0.008, 4, "rgba(255,255,255,.3)");
    fillRR(ctx, r.x + r.w * 0.05, r.y + r.h * 0.03, r.w * 0.9 * c01(lt / SCENE_S), r.h * 0.008, 4, "#fff");
    const ws = String(scene.title || "").toUpperCase().split(/\s+/).slice(0, 7);
    font(ctx, 700, r.w * 0.1, FD);
    let x = r.x + r.w * 0.07, y = r.y + r.h * 0.7;
    const act = Math.floor((lt - 0.15) / 0.3);
    ws.forEach((w, i) => {
      const ww = ctx.measureText(w).width;
      if (x + ww > r.x + r.w * 0.8) { x = r.x + r.w * 0.07; y += r.w * 0.12; }
      if (i === act) fillRR(ctx, x - r.w * 0.015, y - r.w * 0.085, ww + r.w * 0.03, r.w * 0.11, r.w * 0.02, pal.accent);
      ctx.fillStyle = i === act ? onAccent(pal) : rgba("#FFFFFF", i < act ? 1 : 0.4);
      ctx.fillText(w, x, y); x += ww + r.w * 0.03;
    });
    resetTrack(ctx);
    ["heart", "msg", "send"].forEach((ic, i) => {
      const yy = r.y + r.h * (0.5 + i * 0.1), sc = ic === "heart" ? 1 + 0.25 * Math.max(0, Math.sin(t * 5)) : 1;
      ctx.save(); ctx.translate(r.x + r.w * 0.89, yy); ctx.scale(sc, sc);
      icon(ctx, ic, 0, 0, r.w * 0.085, ic === "heart" ? pal.accent : "#FFFFFF", { lw: 2.4 });
      ctx.restore();
    });
    for (let i = 0; i < 6; i++) { // floating hearts
      const ph = ((t * 0.7 + i * 0.17) % 1);
      ctx.save(); ctx.globalAlpha = (1 - ph) * 0.9;
      icon(ctx, "heart", r.x + r.w * (0.89 + 0.05 * Math.sin(ph * 9 + i)), r.y + r.h * (0.5 - ph * 0.35), r.w * (0.05 + 0.02 * (i % 2)), i % 2 ? pal.accent : "#FF3B5C");
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(r.x + r.w * 0.11, r.y + r.h * 0.93, r.w * 0.045, 0, Math.PI * 2); ctx.fillStyle = pal.accent2 || pal.accent; ctx.fill();
    ctx.fillStyle = "#fff"; font(ctx, 600, r.w * 0.05, FB, 0); ctx.fillText("@suamarca", r.x + r.w * 0.19, r.y + r.h * 0.94); resetTrack(ctx);
    ctx.restore();
  });
  floatCard(ctx, r.x + r.w * 0.6, r.y + r.h * 0.08, r.w * 0.85, r.w * 0.26, pal, { ic: "eye", title: "Views", value: `${(1.2 * eOut(lt / 1.3)).toFixed(1).replace(".", ",")} mi`, p: c01((lt - 0.5) / 0.5), t, phase: 1.2 });
}
function mockProduct(ctx, box, pal, t, idx, scene, img) {
  const r = fitBox(box, 1), lt = t - idx * SCENE_S;
  const cx = r.x + r.w / 2, cy = r.y + r.h * 0.47;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.25);
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); fillRR(ctx, r.w * 0.36, -r.w * 0.006, r.w * 0.07, r.w * 0.012, 4, rgba(pal.accent, 0.35)); }
  ctx.restore();
  const g = ctx.createRadialGradient(cx - r.w * 0.1, cy - r.w * 0.12, 0, cx, cy, r.w * 0.36);
  g.addColorStop(0, rgba(pal.accent, 0.95)); g.addColorStop(1, rgba(pal.accent2 || pal.accent, 0.35));
  ctx.beginPath(); ctx.ellipse(cx, cy, r.w * (0.33 + 0.01 * Math.sin(t * 2)), r.w * 0.31, Math.sin(t * 0.6) * 0.3, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  const s = { x: cx - r.w * 0.24, y: cy - r.w * 0.24, w: r.w * 0.48, h: r.w * 0.48, r: r.w * 0.06 };
  ctx.save(); ctx.translate(0, Math.sin(t * 1.6) * r.w * 0.02);
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = r.w * 0.12; ctx.shadowOffsetY = r.w * 0.05; fillRR(ctx, s.x, s.y, s.w, s.h, s.r, pal.surface || "#151524"); ctx.restore();
  ctx.save(); rr(ctx, s.x, s.y, s.w, s.h, s.r); ctx.clip();
  if (img) cover(ctx, img, s.x, s.y, s.w, s.h, 0.5 + 0.5 * Math.sin(t * 0.5));
  else { const pg = ctx.createLinearGradient(s.x, s.y, s.x + s.w, s.y + s.h); pg.addColorStop(0, rgba(pal.text, 0.12)); pg.addColorStop(1, rgba(pal.text, 0.02)); ctx.fillStyle = pg; ctx.fillRect(s.x, s.y, s.w, s.h); icon(ctx, "cart", cx, cy, s.w * 0.38, rgba(pal.text, 0.75), { lw: 1.8 }); }
  ctx.restore(); glare(ctx, s, t * 1.5); ctx.restore();
  // swinging tag
  const p = eBack((lt - 0.35) / 0.6);
  ctx.save(); ctx.translate(r.x + r.w * 0.82, r.y + r.h * 0.12); ctx.rotate(-0.18 * p + Math.sin(t * 2.4) * 0.12); ctx.scale(p, p);
  font(ctx, 700, r.w * 0.075, FD); const tag = scene.kind === "problem" ? "ÚLTIMAS" : "-50%"; const tw = ctx.measureText(tag).width;
  ctx.shadowColor = rgba(pal.accent, 0.6); ctx.shadowBlur = r.w * 0.05;
  fillRR(ctx, -tw / 2 - r.w * 0.045, -r.w * 0.065, tw + r.w * 0.09, r.w * 0.12, r.w * 0.03, pal.accent); ctx.shadowColor = "transparent";
  ctx.fillStyle = onAccent(pal); ctx.fillText(tag, -tw / 2, r.w * 0.028); resetTrack(ctx); ctx.restore();
  floatCard(ctx, r.x - r.w * 0.06, r.y + r.h * 0.78, r.w * 0.56, r.w * 0.15, pal, { ic: "cart", title: "De R$ 599 por", value: "R$ 299", p: c01((lt - 0.55) / 0.5), t, phase: 0.8 });
  floatCard(ctx, r.x + r.w * 0.6, r.y + r.h * 0.6, r.w * 0.46, r.w * 0.15, pal, { ic: "star", title: "2.481 reviews", value: "4,9", p: c01((lt - 0.8) / 0.5), t, phase: 2.2, accent: pal.accent2 });
}
function mockLogo(ctx, box, pal, t, idx) {
  const r = fitBox(box, 1), lt = t - idx * SCENE_S;
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, s = r.w * 0.34;
  for (let i = 0; i < 3; i++) {
    const ph = ((t + i * 0.8) % 2.4) / 2.4;
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.6 + ph * r.w * 0.42, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(pal.accent, (1 - ph) * 0.8); ctx.lineWidth = 3; ctx.stroke();
  }
  ["star", "heart", "check", "trend", "play", "bell"].forEach((ic, i) => {
    const a = t * 0.6 + (i * Math.PI) / 3, rad = r.w * 0.4;
    const p = c01((lt - 0.2 - i * 0.08) / 0.4);
    ctx.save(); ctx.globalAlpha = p;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.7, r.w * 0.05, 0, Math.PI * 2); ctx.fillStyle = rgba("#12121C", 0.95); ctx.fill();
    ctx.strokeStyle = rgba(pal.accent, 0.5); ctx.lineWidth = 2; ctx.stroke();
    icon(ctx, ic, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.7, r.w * 0.05, pal.accent);
    ctx.restore();
  });
  const p = eBack(lt / 0.9);
  ctx.save(); ctx.translate(cx, cy + Math.sin(t * 1.5) * s * 0.04); ctx.rotate((1 - p) * -1.6 + Math.sin(t) * 0.05); ctx.scale(p, p);
  ctx.shadowColor = rgba(pal.accent, 0.7); ctx.shadowBlur = s * 0.6;
  fillRR(ctx, -s / 2, -s / 2, s, s, s * 0.28, pal.accent); ctx.shadowColor = "transparent";
  icon(ctx, "zap", 0, 0, s * 0.66, onAccent(pal)); ctx.restore();
}

/* ---------------- charts ---------------- */
function chart(ctx, box, pal, lt, t, idx, ch, values) {
  const vals = (values && values.length ? values : ch.values || [10, 20, 30]).map(Number);
  const labels = ch.labels || [];
  const pre = ch.prefix || "", suf = ch.suffix || "";
  const cp = eOut((lt - 0.15) / 1.3);
  const { x, y, w, h } = box;
  const u = Math.min(w, h);
  const glowOn = (a = 0.6) => { ctx.shadowColor = rgba(pal.accent, a); ctx.shadowBlur = u * 0.06; };
  const glowOff = () => { ctx.shadowColor = "transparent"; };
  if (ch.kind === "counter") {
    const i = idx === 0 ? 0 : (idx - 1) % vals.length;
    const cx = x + w / 2, cy = y + h / 2, R = u * 0.43;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.5);
    ctx.setLineDash([u * 0.012, u * 0.03]); ctx.beginPath(); ctx.arc(0, 0, R * 1.12, 0, Math.PI * 2); ctx.strokeStyle = rgba(pal.text, 0.25); ctx.lineWidth = u * 0.008; ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    ctx.lineWidth = u * 0.045; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.strokeStyle = rgba(pal.text, 0.08); ctx.stroke();
    glowOn(); ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cp); ctx.strokeStyle = pal.accent; ctx.stroke(); glowOff();
    const ea = -Math.PI / 2 + Math.PI * 2 * cp;
    ctx.beginPath(); ctx.arc(cx + Math.cos(ea) * R, cy + Math.sin(ea) * R, u * 0.035 * (1 + 0.2 * Math.sin(t * 6)), 0, Math.PI * 2); ctx.fillStyle = "#FFFFFF"; ctx.fill();
    ctx.lineCap = "butt";
    const txt = pre + fmt(vals[i] * cp) + suf;
    let fs = u * 0.26; font(ctx, 700, fs);
    while (ctx.measureText(txt).width > R * 1.7 && fs > 10) { fs *= 0.93; font(ctx, 700, fs); }
    ctx.fillStyle = pal.text; ctx.textAlign = "center"; ctx.fillText(txt, cx, cy + fs * 0.32);
    font(ctx, 600, u * 0.065, FM, 0.08); ctx.fillStyle = pal.accent; ctx.fillText((labels[i] || "").toUpperCase(), cx, cy + fs * 0.32 + u * 0.12);
    ctx.textAlign = "left"; resetTrack(ctx);
    badge(ctx, "trend", cx + R * 0.78, cy - R * 0.78, u * 0.065, pal, c01((lt - 0.9) / 0.4), t);
    return;
  }
  if (ch.kind === "kpi") {
    const n = Math.min(3, vals.length), vertical = h > w * 0.9;
    const gap = u * 0.05;
    const cw = vertical ? w : (w - gap * (n - 1)) / n, chh = vertical ? (h - gap * (n - 1)) / n : h * 0.7;
    for (let i = 0; i < n; i++) {
      const q = eBack((lt - 0.1 - i * 0.12) / 0.6);
      const bob = Math.sin(t * 1.6 + i) * u * 0.01;
      const cx = vertical ? x : x + i * (cw + gap), cy = (vertical ? y + i * (chh + gap) : y + (h - chh) / 2) + bob;
      const hi = idx > 0 ? (idx - 1) % n === i : i === 0;
      ctx.save(); ctx.globalAlpha = c01(q); ctx.translate(0, (1 - q) * u * 0.1);
      if (hi) glowOn(0.45);
      fillRR(ctx, cx, cy, cw, chh, u * 0.045, hi ? rgba(pal.accent, 0.16) : pal.surface || "#151524"); glowOff();
      ctx.strokeStyle = hi ? pal.accent : rgba(pal.text, 0.12); ctx.lineWidth = hi ? 3 : 1.5; rr(ctx, cx, cy, cw, chh, u * 0.045); ctx.stroke();
      const m = Math.min(cw, chh);
      font(ctx, 600, m * 0.12, FB, 0); ctx.fillStyle = rgba(pal.text, 0.65); ctx.fillText(labels[i] || "", cx + cw * 0.08, cy + chh * 0.24);
      icon(ctx, ["trend", "users", "zap"][i % 3], cx + cw - m * 0.16, cy + chh * 0.19, m * 0.13, hi ? pal.accent : rgba(pal.text, 0.5));
      font(ctx, 700, Math.min(cw * 0.22, chh * 0.34), FD); ctx.fillStyle = hi ? pal.accent : pal.text;
      ctx.fillText(pre + fmt(vals[i] * cp) + suf, cx + cw * 0.08, cy + chh * 0.6);
      liveBars(ctx, cx + cw * 0.08, cy + chh * 0.7, cw * 0.84, chh * 0.2, { ...pal, accent: hi ? pal.accent : pal.accent2 || pal.accent }, t + i, lt - 0.2, 18);
      resetTrack(ctx); ctx.restore();
    }
    return;
  }
  if (ch.kind === "donut") {
    const v = vals[0] || 0, cx = x + w / 2, cy = y + h * 0.45, R = u * 0.36;
    ctx.lineWidth = u * 0.12; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.strokeStyle = rgba(pal.text, 0.1); ctx.stroke();
    glowOn(); ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (v / 100) * cp); ctx.strokeStyle = pal.accent; ctx.stroke(); glowOff();
    ctx.lineCap = "butt";
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-t * 0.4); ctx.setLineDash([u * 0.01, u * 0.025]); ctx.beginPath(); ctx.arc(0, 0, R * 0.68, 0, Math.PI * 2); ctx.strokeStyle = rgba(pal.text, 0.2); ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    ctx.textAlign = "center"; font(ctx, 700, u * 0.22); ctx.fillStyle = pal.text; ctx.fillText(pre + fmt(v * cp) + suf, cx, cy + u * 0.08);
    font(ctx, 700, u * 0.06, FB, 0);
    labels.slice(0, 2).forEach((l, i) => {
      const lx = cx + (i ? 1 : -1) * u * 0.27;
      ctx.beginPath(); ctx.arc(lx - ctx.measureText(`${l} ${fmt(vals[i] || 0)}${suf}`).width / 2 - u * 0.03, cy + R + u * 0.18, u * 0.016, 0, Math.PI * 2); ctx.fillStyle = i ? rgba(pal.text, 0.4) : pal.accent; ctx.fill();
      ctx.fillStyle = i ? rgba(pal.text, 0.6) : pal.accent; ctx.fillText(`${l} ${fmt(vals[i] || 0)}${suf}`, lx, cy + R + u * 0.2);
    });
    ctx.textAlign = "left"; resetTrack(ctx);
    return;
  }
  if (ch.kind === "progress") {
    const n = vals.length, rowH = h / n, max = Math.max(100, ...vals);
    vals.forEach((v, i) => {
      const q = eOut((lt - 0.1 - i * 0.14) / 1.0);
      const ry = y + i * rowH, hi = idx > 0 ? (idx - 1) % n === i : i === 0;
      font(ctx, 700, rowH * 0.24, FB, 0); ctx.fillStyle = rgba(pal.text, hi ? 1 : 0.8); ctx.fillText(labels[i] || "", x, ry + rowH * 0.34);
      ctx.textAlign = "right"; font(ctx, 700, rowH * 0.3); ctx.fillStyle = hi ? pal.accent : pal.text;
      ctx.fillText(pre + fmt(v * q) + suf, x + w, ry + rowH * 0.36); ctx.textAlign = "left"; resetTrack(ctx);
      const bw = Math.max(rowH * 0.26, w * (v / max) * q), by = ry + rowH * 0.48, bh = rowH * 0.26;
      fillRR(ctx, x, by, w, bh, bh / 2, rgba(pal.text, 0.08));
      if (hi) glowOn(0.5);
      fillRR(ctx, x, by, bw, bh, bh / 2, hi ? pal.accent : pal.accent2 || pal.accent); glowOff();
      ctx.save(); rr(ctx, x, by, bw, bh, bh / 2); ctx.clip();
      const sx = x + ((t * w * 0.5 + i * w * 0.3) % (w * 1.4)) - w * 0.2;
      const sg = ctx.createLinearGradient(sx - w * 0.1, 0, sx + w * 0.1, 0); sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,255,255,.35)"); sg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sg; ctx.fillRect(x, by, bw, bh); ctx.restore();
    });
    return;
  }
  if (ch.kind === "compare") {
    const n = Math.min(2, vals.length), max = Math.max(...vals, 1), bw = w * 0.28;
    for (let i = 0; i < n; i++) {
      const q = eBack((lt - 0.15 - i * 0.3) / 0.9);
      const bx = x + w * (i ? 0.6 : 0.12), base = y + h * 0.84;
      const bh = h * 0.68 * (vals[i] / max) * Math.max(0, q) * (1 + 0.015 * Math.sin(t * 3 + i));
      if (i) glowOn(0.6);
      const g = ctx.createLinearGradient(0, base - bh, 0, base); g.addColorStop(0, i ? pal.accent : rgba(pal.text, 0.35)); g.addColorStop(1, i ? rgba(pal.accent, 0.5) : rgba(pal.text, 0.1));
      fillRR(ctx, bx, base - bh, bw, bh, bw * 0.12, g); glowOff();
      ctx.textAlign = "center"; font(ctx, 700, bw * 0.34); ctx.fillStyle = i ? pal.accent : pal.text;
      ctx.fillText(pre + fmt(vals[i] * c01(q)) + suf, bx + bw / 2, base - bh - bw * 0.14);
      font(ctx, 700, bw * 0.17, FB, 0); ctx.fillStyle = rgba(pal.text, 0.75); ctx.fillText(labels[i] || "", bx + bw / 2, base + bw * 0.25);
      ctx.textAlign = "left"; resetTrack(ctx);
    }
    badge(ctx, "trend", x + w * 0.5, y + h * 0.22, u * 0.07, pal, c01((lt - 1.0) / 0.4), t);
    return;
  }
  if (ch.kind === "line") {
    const n = vals.length, max = Math.max(...vals) * 1.18;
    const px = (i) => x + (w * i) / (n - 1), py = (v) => y + h * 0.84 - (v / max) * h * 0.76;
    ctx.strokeStyle = rgba(pal.text, 0.08); ctx.lineWidth = 1;
    for (let gI = 0; gI < 4; gI++) { ctx.beginPath(); ctx.moveTo(x, y + h * (0.1 + gI * 0.245)); ctx.lineTo(x + w, y + h * (0.1 + gI * 0.245)); ctx.stroke(); }
    const upto = cp * (n - 1), pts = [];
    for (let i = 0; i <= Math.floor(upto); i++) pts.push([px(i), py(vals[i])]);
    const fi = Math.floor(upto);
    if (fi < n - 1) { const f = upto - fi; pts.push([lerp(px(fi), px(fi + 1), f), lerp(py(vals[fi]), py(vals[fi + 1]), f)]); }
    if (pts.length > 1) {
      const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, rgba(pal.accent, 0.4)); gr.addColorStop(1, rgba(pal.accent, 0));
      ctx.beginPath(); ctx.moveTo(pts[0][0], y + h * 0.84); pts.forEach(([a, b]) => ctx.lineTo(a, b)); ctx.lineTo(pts[pts.length - 1][0], y + h * 0.84); ctx.closePath(); ctx.fillStyle = gr; ctx.fill();
      glowOn(); ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.strokeStyle = pal.accent; ctx.lineWidth = u * 0.022; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); glowOff(); ctx.lineCap = "butt";
      pts.slice(0, -1).forEach(([a, b]) => { ctx.beginPath(); ctx.arc(a, b, u * 0.012, 0, Math.PI * 2); ctx.fillStyle = pal.text; ctx.fill(); });
      const [lx, ly] = pts[pts.length - 1];
      const pr = (t * 1.2) % 1;
      ctx.beginPath(); ctx.arc(lx, ly, u * (0.03 + pr * 0.06), 0, Math.PI * 2); ctx.strokeStyle = rgba(pal.accent, 1 - pr); ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(lx, ly, u * 0.028, 0, Math.PI * 2); ctx.fillStyle = "#FFFFFF"; ctx.fill();
      const lv = pre + fmt(vals[Math.min(n - 1, Math.round(upto))]) + suf;
      font(ctx, 700, u * 0.085); const tw = ctx.measureText(lv).width;
      const bx = Math.max(x, Math.min(x + w - tw - u * 0.08, lx - tw / 2));
      fillRR(ctx, bx - u * 0.04, ly - u * 0.2, tw + u * 0.08, u * 0.12, u * 0.035, pal.accent);
      ctx.fillStyle = onAccent(pal); ctx.fillText(lv, bx, ly - u * 0.11); resetTrack(ctx);
    }
    font(ctx, 600, u * 0.05, FM, 0); ctx.fillStyle = rgba(pal.text, 0.55); ctx.textAlign = "center";
    labels.forEach((l, i) => ctx.fillText(l, px(i), y + h * 0.97)); ctx.textAlign = "left"; resetTrack(ctx);
    return;
  }
  // bars
  const n = vals.length, max = Math.max(...vals) * 1.12, gap = w * 0.045, bw = (w - gap * (n - 1)) / n;
  const top = vals.indexOf(Math.max(...vals));
  vals.forEach((v, i) => {
    const q = eBack((lt - 0.1 - i * 0.08) / 0.7);
    const base = y + h * 0.86, bx = x + i * (bw + gap);
    const bh = h * 0.72 * (v / max) * Math.max(0, q) * (1 + 0.02 * Math.sin(t * 3 + i));
    const hi = i === top || (idx > 0 && (idx + 1) % n === i);
    if (hi) glowOn(0.6);
    const g = ctx.createLinearGradient(0, base - bh, 0, base); g.addColorStop(0, hi ? pal.accent : rgba(pal.text, 0.28)); g.addColorStop(1, hi ? rgba(pal.accent, 0.55) : rgba(pal.text, 0.08));
    fillRR(ctx, bx, base - bh, bw, bh, bw * 0.16, g); glowOff();
    ctx.textAlign = "center";
    if (q > 0.5) { font(ctx, 700, Math.min(bw * 0.36, u * 0.085)); ctx.fillStyle = hi ? pal.accent : rgba(pal.text, 0.85); ctx.fillText(pre + fmt(v) + suf, bx + bw / 2, base - bh - u * 0.03); }
    font(ctx, 600, Math.min(bw * 0.3, u * 0.055), FM, 0); ctx.fillStyle = rgba(pal.text, 0.6); ctx.fillText(labels[i] || "", bx + bw / 2, base + u * 0.075);
    ctx.textAlign = "left"; resetTrack(ctx);
  });
  if (top >= 0) badge(ctx, "trend", x + top * (bw + gap) + bw / 2, y + h * 0.86 - h * 0.72 * (vals[top] / max) - u * 0.2, u * 0.055, pal, c01((lt - 1.0) / 0.4), t);
}

/* ---------------- devices (mockups) — no skew, true proportions ---------------- */
function device(ctx, box, pal, t, cfg, idx, scene) {
  const kind = cfg.preview.device || "phone", angle = cfg.preview.angle || "tilt";
  const ratios = { phone: 9 / 19.5, tablet: 4 / 3, laptop: 16 / 11, monitor: 16 / 11.5, billboard: 2.5 };
  const pad = kind === "phone" ? 0.04 : kind === "billboard" ? 0.03 : 0.1;
  const r = fitBox({ x: box.x + box.w * pad, y: box.y + box.h * pad, w: box.w * (1 - pad * 2), h: box.h * (1 - pad * 2) }, ratios[kind] || 1);
  const w = r.w, h = r.h, lt = t - idx * SCENE_S;
  if (kind === "billboard") {
    const gx = box.x + box.w / 2, gy = r.y + r.h * 0.4, gr = Math.max(box.w, box.h) * 0.6;
    const sky = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    sky.addColorStop(0, rgba(pal.accent2 || pal.accent, 0.16)); sky.addColorStop(1, rgba(pal.accent2 || pal.accent, 0));
    ctx.fillStyle = sky; ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    for (let i = 0; i < 16; i++) {
      const bw = box.w / 16, bh = box.h * (0.14 + ((i * 53) % 30) / 100), bx = box.x + i * bw, by = box.y + box.h - bh;
      const fade = Math.sin(Math.PI * (i + 0.5) / 16);
      ctx.fillStyle = rgba(pal.text, 0.06 * fade); ctx.fillRect(bx, by, bw * 0.92, bh);
      for (let k = 0; k < 8; k++) if ((i * 7 + k * 3 + Math.floor(t * 1.5 + i)) % 5 === 0) { ctx.fillStyle = rgba(pal.accent, 0.35); ctx.fillRect(bx + bw * (0.2 + (k % 2) * 0.4), by + bh * (0.1 + Math.floor(k / 2) * 0.2), bw * 0.18, bh * 0.06); }
    }
  }
  const cx = r.x + w / 2, cy = r.y + h / 2;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 1.2) * h * 0.012);
  const push = 1 + 0.06 * eIO(t / TOTAL_S);
  let rot = 0, depth = 0;
  if (angle === "tilt") { rot = -0.11 + Math.sin(t * 0.7) * 0.03; ctx.scale(push * 0.94, push * 0.94); }
  else if (angle === "iso") { rot = -0.2 + Math.sin(t * 0.6) * 0.05; depth = 1; ctx.scale(push * 0.86, push * 0.86); }
  else if (angle === "close") { const z = 1.28 + 0.1 * eIO(t / TOTAL_S); ctx.scale(z, z); ctx.translate(lerp(w * 0.08, -w * 0.08, eIO(t / TOTAL_S)), h * 0.05); }
  else ctx.scale(push, push);
  ctx.rotate(rot);
  ctx.translate(-w / 2, -h / 2);
  const shell = (x, y, ww, hh, rad, col) => fillRR(ctx, x, y, ww, hh, rad, col);
  let s;
  if (depth) { // 3D thickness: stacked offset layers (no distortion)
    for (let k = 6; k >= 1; k--) {
      const o = k * Math.min(w, h) * 0.006;
      if (kind === "phone") shell(o, o, w, h, w * 0.17, rgba("#2A2A36", 1 - k * 0.1));
      else if (kind === "laptop") shell(w * 0.06 + o, o, w * 0.88, h * 0.88, w * 0.025, rgba("#2A2A36", 1 - k * 0.1));
      else if (kind === "monitor") shell(o, o, w, h * 0.8, w * 0.02, rgba("#2A2A36", 1 - k * 0.1));
      else shell(o, o, w, kind === "billboard" ? h * 0.72 : h, w * 0.05, rgba("#2A2A36", 1 - k * 0.1));
    }
  }
  ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = Math.min(w, h) * 0.14; ctx.shadowOffsetY = Math.min(w, h) * 0.06;
  if (kind === "phone") {
    ctx.shadowColor = "transparent";
    phoneBody(ctx, { x: 0, y: 0, w, h }, pal, t, idx, scene, cfg.image);
  } else if (kind === "tablet") {
    shell(0, 0, w, h, w * 0.05, "#0A0A0E"); ctx.shadowColor = "transparent";
    ctx.strokeStyle = rgba("#FFFFFF", 0.2); ctx.lineWidth = Math.max(2, w * 0.005); rr(ctx, 0, 0, w, h, w * 0.05); ctx.stroke();
    s = { x: w * 0.035, y: w * 0.035, w: w * 0.93, h: h - w * 0.07, r: w * 0.025 };
    screenUI(ctx, s, pal, t, idx, scene, cfg.image);
  } else if (kind === "laptop") {
    const sh = h * 0.88;
    shell(w * 0.06, 0, w * 0.88, sh, w * 0.025, "#0A0A0E"); ctx.shadowColor = "transparent";
    ctx.strokeStyle = rgba("#FFFFFF", 0.15); ctx.lineWidth = 2; rr(ctx, w * 0.06, 0, w * 0.88, sh, w * 0.025); ctx.stroke();
    s = { x: w * 0.075, y: w * 0.018, w: w * 0.85, h: sh - w * 0.036, r: w * 0.01 };
    screenUI(ctx, s, pal, t, idx, scene, cfg.image);
    const bg = ctx.createLinearGradient(0, sh, 0, h); bg.addColorStop(0, "#4A4A58"); bg.addColorStop(1, "#22222C");
    ctx.beginPath(); ctx.moveTo(0, sh + h * 0.015); ctx.lineTo(w, sh + h * 0.015); ctx.lineTo(w * 0.965, h); ctx.lineTo(w * 0.035, h); ctx.closePath(); ctx.fillStyle = bg; ctx.fill();
    fillRR(ctx, w * 0.42, sh + h * 0.015, w * 0.16, h * 0.03, h * 0.012, "#1A1A22");
  } else if (kind === "monitor") {
    const sh = h * 0.8;
    shell(0, 0, w, sh, w * 0.018, "#0A0A0E"); ctx.shadowColor = "transparent";
    ctx.strokeStyle = rgba("#FFFFFF", 0.15); ctx.lineWidth = 2; rr(ctx, 0, 0, w, sh, w * 0.018); ctx.stroke();
    s = { x: w * 0.015, y: w * 0.015, w: w * 0.97, h: sh - w * 0.03, r: w * 0.008 };
    screenUI(ctx, s, pal, t, idx, scene, cfg.image);
    const st = ctx.createLinearGradient(0, sh, 0, h); st.addColorStop(0, "#3A3A46"); st.addColorStop(1, "#1C1C24");
    ctx.fillStyle = st; ctx.fillRect(w * 0.45, sh, w * 0.1, h * 0.15); fillRR(ctx, w * 0.3, h * 0.94, w * 0.4, h * 0.06, h * 0.025, "#2E2E38");
  } else {
    const ph = h * 0.72;
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#1C1C24"; ctx.fillRect(w * 0.22, ph, w * 0.045, h - ph); ctx.fillRect(w * 0.735, ph, w * 0.045, h - ph);
    ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = w * 0.05;
    shell(0, 0, w, ph, w * 0.012, "#121218"); ctx.shadowColor = "transparent";
    s = { x: w * 0.015, y: w * 0.015, w: w * 0.97, h: ph - w * 0.03, r: w * 0.006, billboard: true };
    screenUI(ctx, s, pal, t, idx, scene, cfg.image);
    const on = c01((t - 0.3) / 0.6) * (0.85 + 0.15 * Math.sin(t * 9));
    for (let i = 0; i < 4; i++) {
      const lx = w * (0.12 + i * 0.25);
      ctx.fillStyle = "#2A2A33"; ctx.fillRect(lx, -h * 0.05, w * 0.05, h * 0.03);
      const lg = ctx.createRadialGradient(lx + w * 0.025, 0, 0, lx + w * 0.025, h * 0.1, h * 0.4);
      lg.addColorStop(0, `rgba(255,250,220,${0.4 * on})`); lg.addColorStop(1, "rgba(255,250,220,0)");
      ctx.fillStyle = lg; ctx.fillRect(lx - h * 0.3, 0, h * 0.65, h * 0.45);
    }
  }
  if (s) glare(ctx, s, t);
  ctx.restore();
  ctx.shadowColor = "transparent";
  // floating UI cards around the device
  if (angle !== "close") {
    const ch = Math.min(box.w, box.h) * 0.1;
    const cw = ch * 3.3;
    const cards = [
      { ic: "bell", title: "Notificação", value: ["Novo pedido!", "Prompt pronto", "+1.200 views", "Download liberado", "Pronto para postar"][idx % 5] },
      { ic: "trend", title: "Conversão", value: `+${fmt(48 * eOut(lt / 1.2))}%`, accent: pal.accent2 },
      { ic: "star", title: "Avaliação", value: "4,9 ★★★★★" },
    ];
    const spots = kind === "billboard" ? [[0.02, 0.02], [0.68, 0.0]] : kind === "phone" ? [[0.02, 0.18], [0.62, 0.62], [0.6, 0.08]] : [[-0.02, 0.1], [0.62, 0.74], [0.66, 0.02]];
    const pts = kind === "billboard"
      ? [[r.x + r.w * 0.03, r.y - ch * 0.55], [r.x + r.w * 0.97 - cw, r.y + r.h * 0.72 - ch * 0.45]]
      : spots.map(([sx, sy]) => [box.x + box.w * sx, box.y + box.h * sy]);
    pts.forEach(([px, py], i) => floatCard(ctx, px, py, cw, ch, pal, { ...cards[i], p: c01((lt - 0.45 - i * 0.2) / 0.45), t, phase: i * 1.7 }));
  }
}

/* ---------------- text motion styles ---------------- */
function bigOutline(ctx, W, H, pal, t, word) {
  if (!word) return;
  const size = Math.min(W, H) * 0.42;
  font(ctx, 700, size, FD, -0.04);
  ctx.save(); ctx.globalAlpha = 0.07; ctx.strokeStyle = pal.text; ctx.lineWidth = Math.max(2, size * 0.012);
  const tw = ctx.measureText(word + "  ").width;
  for (let k = -1; k < 3; k++) ctx.strokeText(word, -((t * W * 0.06) % tw) + k * tw, H * 0.5 + size * 0.35);
  ctx.restore(); resetTrack(ctx);
}
function textStyle(ctx, W, H, pal, lt, t, scene, style, idx) {
  const land = W / H > 1.25, u = Math.min(W, H) / 100;
  const padX = W * 0.07, maxW = W - padX * 2;
  const big = land ? H * 0.2 : W * 0.17;
  const title = scene.title || "";
  const firstWord = title.split(/\s+/).sort((a, b) => b.length - a.length)[0]?.toUpperCase();
  if (style !== "typewriter" && style !== "split") bigOutline(ctx, W, H, pal, t, firstWord);
  const iconName = ["flame", "alert", "zap", "star", "arrow"][idx % 5];
  if (style === "kinetic") {
    const up = title.toUpperCase();
    const ws = tokens(up);
    const per = 2.1 / Math.max(1, ws.length);
    const size = fitSize(ctx, up, maxW, big, 4);
    font(ctx, 700, size);
    const { lines, space } = wrap(ctx, up, maxW);
    const lh = size * 1.02, totalH = lines.length * lh;
    const shake = Math.sin(t * 40) * u * 0.08;
    let k = 0;
    lines.forEach((line, li) => {
      let x = padX + (maxW - line.width) / 2;
      const base = H / 2 - totalH / 2 + size * 0.85 + li * lh;
      line.words.forEach((wd) => {
        const d = 0.08 + k * per, p = eBack((lt - d) / 0.35), a = c01((lt - d) / 0.1);
        const active = lt >= d && lt < d + per;
        const sc = 1 + (1 - p) * 0.9;
        ctx.save(); ctx.translate(x + wd.width / 2 + (active ? shake : 0), base - size * 0.35); ctx.scale(sc, sc); ctx.rotate((1 - p) * 0.12);
        if (active) { ctx.shadowColor = rgba(pal.accent, 0.7); ctx.shadowBlur = size * 0.4; fillRR(ctx, -wd.width / 2 - size * 0.1, -size * 0.55, wd.width + size * 0.2, size * 1.05, size * 0.14, rgba(pal.accent, a)); ctx.shadowColor = "transparent"; }
        ctx.fillStyle = rgba(active ? onAccent(pal) : pal.text, a); ctx.textAlign = "center"; ctx.fillText(wd.w, 0, size * 0.35);
        ctx.restore();
        x += wd.width + space; k += 1;
      });
    });
    resetTrack(ctx);
    badge(ctx, iconName, W / 2, H / 2 - totalH / 2 - u * 9, u * 5, pal, c01((lt - 0.05) / 0.4), t);
    if (scene.text) para(ctx, scene.text, padX, H / 2 + totalH / 2 + u * 3, maxW, u * 4.4, rgba(pal.text, 0.8 * c01((lt - 1.4) / 0.4)), "center");
    return;
  }
  if (style === "captions") {
    for (let i = 0; i < 4; i++) { // audio visualizer
      const n = 28, bw = W / n;
      for (let j = 0; j < n; j++) {
        const v = 0.3 + 0.7 * Math.abs(Math.sin(t * (3 + i) + j * 0.7) * Math.cos(t * 1.7 + j * 0.3));
        if (i === 0) { const bh = H * 0.12 * v; fillRR(ctx, j * bw + bw * 0.25, H * 0.9 - bh, bw * 0.5, bh, bw * 0.25, rgba(j % 2 ? pal.accent : pal.text, 0.25)); }
      }
    }
    const ws = tokens(title.toUpperCase());
    const per = 2.3 / Math.max(1, ws.length);
    const activeIdx = Math.floor((lt - 0.15) / per);
    const size = fitSize(ctx, ws.join(" "), maxW, land ? H * 0.14 : W * 0.135, 4);
    font(ctx, 700, size);
    const { lines, space: sp0 } = wrap(ctx, ws.join(" "), maxW * 0.92);
    const space = sp0 * 1.6;
    let k = 0;
    const lh = size * 1.22, y0 = H * (land ? 0.5 : 0.5) - (lines.length * lh) / 2;
    lines.forEach((line, li) => {
      let x = padX + (maxW - (line.width + (line.words.length - 1) * (space - sp0))) / 2;
      const base = y0 + size + li * lh;
      line.words.forEach((wd) => {
        const st = k < activeIdx ? 1 : k === activeIdx ? 2 : 0;
        const pop = st === 2 ? eBack(((lt - 0.15) - k * per) / 0.22) : 1;
        ctx.save(); ctx.translate(x + wd.width / 2, base - size * 0.35); ctx.scale(st === 2 ? 0.94 + 0.08 * pop : 1, st === 2 ? 0.94 + 0.08 * pop : 1); ctx.rotate(st === 2 ? -0.03 : 0);
        if (st === 2) { ctx.shadowColor = rgba(pal.accent, 0.7); ctx.shadowBlur = size * 0.5; fillRR(ctx, -wd.width / 2 - size * 0.14, -size * 0.6, wd.width + size * 0.28, size * 1.12, size * 0.2, pal.accent); ctx.shadowColor = "transparent"; }
        ctx.lineWidth = size * 0.14; ctx.strokeStyle = "rgba(0,0,0,.55)"; ctx.lineJoin = "round"; ctx.textAlign = "center";
        if (st !== 2) ctx.strokeText(wd.w, 0, size * 0.35);
        ctx.fillStyle = st === 2 ? onAccent(pal) : st === 1 ? pal.text : rgba(pal.text, 0.38);
        ctx.fillText(wd.w, 0, size * 0.35);
        ctx.restore();
        x += wd.width + space; k += 1;
      });
    });
    resetTrack(ctx);
    floatCard(ctx, padX, H * 0.08, Math.min(W * 0.5, u * 40), u * 11, pal, { ic: "msg", title: "Legenda ao vivo", value: `${String(idx + 1).padStart(2, "0")} / 05`, p: c01(lt / 0.4), t });
    return;
  }
  if (style === "typewriter") {
    const fw = maxW, fh = H * (land ? 0.62 : 0.5), fx = padX, fy = H / 2 - fh / 2;
    ctx.save(); ctx.translate(0, Math.sin(t * 1.2) * u * 0.5);
    ctx.shadowColor = rgba(pal.accent, 0.25); ctx.shadowBlur = u * 6;
    fillRR(ctx, fx, fy, fw, fh, u * 2.4, rgba("#0A0A10", 0.92)); ctx.shadowColor = "transparent";
    ctx.strokeStyle = rgba(pal.accent, 0.4); ctx.lineWidth = 2; rr(ctx, fx, fy, fw, fh, u * 2.4); ctx.stroke();
    ["#FF5F57", "#FEBC2E", "#28C840"].forEach((c, i) => { ctx.beginPath(); ctx.arc(fx + u * (3.5 + i * 2.8), fy + u * 3.5, u * 0.9, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); });
    font(ctx, 500, u * 2.2, FM, 0); ctx.fillStyle = rgba(pal.text, 0.4); ctx.fillText("mercadomotion.ai — terminal", fx + u * 13, fy + u * 4.2);
    const ix = fx + u * 5, iw = fw - u * 10;
    const size = fitSize(ctx, title, iw, land ? H * 0.1 : W * 0.09, 4, FM, 600);
    const n = Math.max(0, Math.floor((lt - 0.12) * 30));
    font(ctx, 600, size, FM, -0.01);
    const { lines } = wrap(ctx, title, iw);
    const totalH = lines.length * size * 1.25, y0 = fy + u * 8 + (fh - u * 8 - totalH) / 2;
    let rem = n, cx = ix, cy = y0 + size;
    lines.forEach((line, li) => {
      const s = line.words.map((w) => w.w).join(" "), part = s.slice(0, Math.max(0, rem));
      rem -= s.length + 1;
      const y = y0 + size + li * size * 1.25;
      ctx.fillStyle = li === 0 ? pal.accent : pal.text;
      if (li === 0) { ctx.shadowColor = rgba(pal.accent, 0.6); ctx.shadowBlur = size * 0.4; }
      ctx.fillText(part, ix, y); ctx.shadowColor = "transparent";
      if (part.length) { cx = ix + ctx.measureText(part).width; cy = y; }
    });
    if (Math.floor(lt * 3) % 2 === 0 || n < title.length) fillRR(ctx, cx + size * 0.08, cy - size * 0.82, size * 0.55, size * 1.0, 3, pal.accent);
    ctx.fillStyle = "rgba(255,255,255,0.025)"; for (let yy = fy; yy < fy + fh; yy += 4) ctx.fillRect(fx, yy, fw, 1);
    resetTrack(ctx); ctx.restore();
    if (scene.text) para(ctx, scene.text, padX, fy + fh + u * 2, maxW, u * 4, rgba(pal.text, 0.8 * c01((lt - 1.8) / 0.4)), "left", FM, 500);
    return;
  }
  if (style === "stack") {
    const ws = title.toUpperCase().split(/\s+/).filter(Boolean).slice(0, 6);
    const rowH = Math.min((H * 0.8) / Math.max(1, ws.length), land ? H * 0.26 : W * 0.26);
    const y0 = H / 2 - (ws.length * rowH) / 2;
    ws.forEach((w, i) => {
      const size = fitSize(ctx, w, maxW, rowH * 0.98, 1);
      font(ctx, 700, size);
      const tw = ctx.measureText(w).width, dir = i % 2 ? 1 : -1;
      const p = eOut((lt - 0.06 - i * 0.12) / 0.55);
      const drift = Math.sin(t * 1.2 + i) * u * 0.8;
      const x = (i % 2 ? padX + maxW - tw : padX) + dir * (1 - p) * W * 0.8 + drift;
      const yy = y0 + (i + 1) * rowH - rowH * 0.14;
      if (i % 2) { ctx.shadowColor = rgba(pal.accent, 0.5); ctx.shadowBlur = size * 0.3; }
      ctx.fillStyle = rgba(i % 2 ? pal.accent : pal.text, c01(p * 1.4));
      ctx.fillText(w, x, yy); ctx.shadowColor = "transparent";
      if (i === 0) fillRR(ctx, x, yy + size * 0.08, tw * eOut((lt - 0.4) / 0.5), size * 0.06, size * 0.03, pal.accent);
    });
    resetTrack(ctx);
    badge(ctx, iconName, W - padX - u * 5, y0 - u * 4, u * 4.5, pal, c01((lt - 0.3) / 0.4), t);
    return;
  }
  if (style === "split") {
    const p = eOut((lt - 0.05) / 0.5), mid = H * 0.52;
    ctx.save(); ctx.globalAlpha = 0.12 + 0.05 * Math.sin(t * 2);
    icon(ctx, "quote", W / 2, H * 0.2, Math.min(W, H) * 0.2, pal.accent);
    ctx.restore();
    ctx.shadowColor = rgba(pal.accent, 0.7); ctx.shadowBlur = u * 2;
    fillRR(ctx, W / 2 - (maxW / 2) * p, mid - u * 0.3, maxW * p, u * 0.6, u * 0.3, pal.accent); ctx.shadowColor = "transparent";
    ctx.beginPath(); ctx.arc(W / 2 + Math.sin(t * 1.5) * maxW * 0.45 * p, mid, u * 1.1, 0, Math.PI * 2); ctx.fillStyle = "#FFFFFF"; ctx.fill();
    const size = fitSize(ctx, title, maxW, land ? H * 0.13 : W * 0.115, 3, FD, 700);
    font(ctx, 700, size);
    const tl = wrap(ctx, title, maxW).lines;
    const q = eOut((lt - 0.3) / 0.7);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, mid - u); ctx.clip();
    tl.forEach((l, i) => {
      const s = l.words.map((w) => w.w).join(" ");
      ctx.fillStyle = pal.text;
      ctx.fillText(s, padX + (maxW - l.width) / 2, mid - u * 3.5 - (tl.length - 1 - i) * size * 1.05 + (1 - q) * size * 3);
    });
    ctx.restore();
    if (scene.text) {
      const s2 = fitSize(ctx, scene.text, maxW, size * 0.7, 2, FD, 500);
      font(ctx, 500, s2, FD, -0.01); ctx.font = `italic ${ctx.font}`;
      const bl = wrap(ctx, scene.text, maxW).lines;
      ctx.save(); ctx.beginPath(); ctx.rect(0, mid + u, W, H); ctx.clip();
      bl.forEach((l, i) => {
        const s = l.words.map((w) => w.w).join(" ");
        ctx.fillStyle = pal.accent;
        ctx.fillText(s, padX + (maxW - l.width) / 2, mid + u * 3.5 + s2 * 0.9 + i * s2 * 1.15 - (1 - q) * s2 * 3);
      });
      ctx.restore();
    }
    resetTrack(ctx);
    return;
  }
  // impact
  const up = title.toUpperCase();
  const size = fitSize(ctx, up, maxW, big, 4);
  font(ctx, 700, size);
  const { lines } = wrap(ctx, up, maxW);
  const lh = size * 0.98, totalH = lines.length * lh;
  const y0 = H / 2 - totalH / 2 - (scene.text ? u * 4 : 0);
  badge(ctx, iconName, padX + u * 4.5, y0 - u * 7, u * 4.5, pal, c01((lt - 0.05) / 0.4), t);
  lines.forEach((l, i) => {
    const s = l.words.map((w) => w.w).join(" ");
    const base = y0 + size * 0.86 + i * lh;
    const p = eOut((lt - 0.12 - i * 0.1) / 0.42);
    if (i === 0) { ctx.shadowColor = rgba(pal.accent, 0.5); ctx.shadowBlur = size * 0.3; fillRR(ctx, padX - size * 0.1, base - size * 0.82, (l.width + size * 0.2) * eOut((lt - 0.05) / 0.45), size * 0.98, size * 0.08, pal.accent); ctx.shadowColor = "transparent"; }
    ctx.save(); ctx.beginPath(); ctx.rect(0, base - size * 0.95, W, size * 1.15); ctx.clip();
    ctx.fillStyle = i === 0 ? onAccent(pal) : i === lines.length - 1 ? pal.accent : pal.text;
    ctx.fillText(s, padX + Math.sin(t * 1.3 + i) * u * 0.4, base + (1 - p) * size * 1.1);
    ctx.restore();
  });
  resetTrack(ctx);
  if (scene.text) para(ctx, scene.text, padX, y0 + totalH + u * 2.5, maxW, u * 4.6, rgba(pal.text, 0.85 * c01((lt - 0.7) / 0.4)));
  font(ctx, 600, u * 2.4, FM, 0.1); ctx.fillStyle = rgba(pal.accent, 0.9);
  ctx.fillText(`${String(idx + 1).padStart(2, "0")} / 05`, padX, H - u * 7); resetTrack(ctx);
}

/* ---------------- watermark & ui ---------------- */
function watermark(ctx, W, H) {
  const s = Math.min(W, H) * 0.05;
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.globalAlpha = 0.16;
  font(ctx, 700, s, FD, -0.02);
  const tw = ctx.measureText("mercadomotion.ai").width + s * 1.3;
  icon(ctx, "zap", -tw / 2 + s * 0.5, -s * 0.32, s, "#FFFFFF");
  ctx.fillStyle = "#FFFFFF"; ctx.fillText("mercadomotion.ai", -tw / 2 + s * 1.2, 0);
  font(ctx, 600, s * 0.3, FM, 0.08); ctx.textAlign = "center";
  ctx.fillText("PRÉVIA", 0, s * 0.68);
  resetTrack(ctx); ctx.restore();
}
function progressUi(ctx, W, H, pal, t, n) {
  const pad = Math.min(W, H) * 0.016, gap = pad * 0.5, bw = (W - pad * 2 - gap * (n - 1)) / n, bh = Math.max(3, H * 0.004);
  for (let i = 0; i < n; i++) {
    const x = pad + i * (bw + gap), y = H - pad - bh;
    fillRR(ctx, x, y, bw, bh, bh, rgba(pal.text, 0.15));
    const p = c01((t - i * SCENE_S) / SCENE_S);
    if (p > 0) fillRR(ctx, x, y, bw * p, bh, bh, p >= 1 ? rgba(pal.text, 0.5) : pal.accent);
  }
}

/* ---------------- public API ---------------- */
export function buildCfg({ type = "template", preview = {}, edits, headline: hl, subheadline, ctaText, brandColor, image }) {
  const base = (preview.scenes && preview.scenes.length ? preview.scenes : [{ title: "Seu título aqui", text: "" }]).map((s, i) => ({
    kind: KINDS[Math.min(i, 5)], label: s.label || LABELS[Math.min(i, 5)], title: s.title || "", text: s.text || "" }));
  const es = edits?.scenes || [];
  const scenes = base.map((s, i) => ({ ...s, title: es[i]?.title ?? s.title, text: es[i]?.text ?? s.text }));
  if (hl) scenes[0].title = hl;
  if (subheadline) scenes[0].text = subheadline;
  if (ctaText && scenes.length) scenes[scenes.length - 1].text = ctaText;
  const pal = { bg: "#0B0B10", surface: "#151524", accent: "#D7FF2F", accent2: "#2EE9C6", text: "#F5F6FA", ...(preview.palette || {}), ...(edits?.palette || {}) };
  if (brandColor) pal.accent = brandColor;
  return { type, preview, scenes, pal, chartValues: edits?.chart_values?.length ? edits.chart_values : null, image: image || null };
}

export function drawFrame(ctx, W, H, t, cfg, opts = {}) {
  const { type, preview, scenes, pal } = cfg;
  const n = scenes.length;
  const total = n * SCENE_S;
  t = Math.max(0, Math.min(total - 0.0001, t));
  const idx = Math.min(n - 1, Math.floor(t / SCENE_S));
  const lt = t - idx * SCENE_S;
  const scene = scenes[idx];
  ctx.save();
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; resetTrack(ctx);
  background(ctx, W, H, pal, t, idx);
  ctx.save();
  // camera: continuous push-in + drift
  const zs = 1 + 0.045 * eIO(lt / SCENE_S) + 0.02 * (1 - eOut(lt / 0.5));
  ctx.translate(W / 2 + Math.sin(t * 0.5) * W * 0.004, H / 2 + Math.cos(t * 0.4) * H * 0.004);
  ctx.scale(zs, zs); ctx.rotate(Math.sin(t * 0.3) * 0.004);
  ctx.translate(-W / 2, -H / 2);
  const L = layout(W, H, type);
  if (type === "text") {
    textStyle(ctx, W, H, pal, lt, t, scene, preview.style || "impact", idx);
  } else if (type === "data") {
    const tbm = textBlock(ctx, L, W, H, pal, lt, t, scene, idx, preview.variant || "saas", false, L.land ? 0.9 : 1);
    const box0 = L.land ? { x: W * 0.54, y: H * 0.17, w: W * 0.39, h: H * 0.68 } : L.square ? { x: L.mock.x + L.mock.w * 0.04, y: L.mock.y + L.mock.h * 0.04, w: L.mock.w * 0.92, h: L.mock.h * 0.9 } : { x: W * 0.08, y: H * 0.42, w: W * 0.84, h: H * 0.5 };
    const box = fillBelow(L, H, box0, tbm, Math.min(W, H) / 100);
    const mp = eOut((lt - 0.05) / 0.6);
    ctx.save(); ctx.globalAlpha = mp; ctx.translate(0, (1 - mp) * H * 0.05);
    chart(ctx, box, pal, lt, t, idx, preview.chart || { kind: "bars", values: [20, 40, 60] }, cfg.chartValues);
    ctx.restore();
  } else if (type === "mockup") {
    const tbm = textBlock(ctx, L, W, H, pal, lt, t, scene, idx, "saas", false, L.land ? 1 : 0.85);
    const mp = eOut((lt - 0.05) / 0.7);
    ctx.save(); ctx.globalAlpha = mp; ctx.translate(0, (1 - mp) * H * 0.06);
    device(ctx, fillBelow(L, H, L.mock, tbm, Math.min(W, H) / 100), pal, t, cfg, idx, scene);
    ctx.restore();
  } else {
    const mockup = preview.mockup || "dashboard";
    const typeOnly = mockup === "type" || mockup === "code" || (mockup === "logo" && scene.kind !== "hook" && scene.kind !== "cta");
    const tbm = textBlock(ctx, L, W, H, pal, lt, t, scene, idx, preview.variant || "saas", typeOnly, 1);
    if (!typeOnly) {
      const mp = eOut((lt - 0.05) / 0.7);
      ctx.save();
      ctx.globalAlpha = mp;
      ctx.translate(0, (1 - mp) * H * 0.06);
      if (scene.kind === "problem") ctx.filter = "saturate(0.4) brightness(0.85)";
      const box = fillBelow(L, H, L.mock, tbm, Math.min(W, H) / 100);
      if (mockup === "phone") mockPhone(ctx, box, pal, t, idx, scene, cfg.image);
      else if (mockup === "browser") mockScreen(ctx, box, pal, t, idx, scene, cfg.image, true);
      else if (mockup === "social") mockSocial(ctx, box, pal, t, idx, scene, cfg.image);
      else if (mockup === "product") mockProduct(ctx, box, pal, t, idx, scene, cfg.image);
      else if (mockup === "logo") mockLogo(ctx, box, pal, t, idx);
      else mockScreen(ctx, box, pal, t, idx, scene, cfg.image, false);
      ctx.filter = "none";
      ctx.restore();
    }
  }
  ctx.restore();
  finish(ctx, W, H);
  wipe(ctx, W, H, pal, lt, idx, n);
  if (t < 0.25) { ctx.globalAlpha = 1 - t / 0.25; ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (opts.watermark) watermark(ctx, W, H);
  if (opts.ui) progressUi(ctx, W, H, pal, t, n);
  ctx.restore();
  return idx;
}

export async function ensureFonts() {
  if (!document.fonts) return;
  await Promise.all([`700 40px 'Space Grotesk'`, `500 40px 'Space Grotesk'`, `500 40px 'IBM Plex Mono'`, `600 40px 'IBM Plex Mono'`, `500 40px 'Figtree'`, `600 40px 'Figtree'`, `700 40px 'Figtree'`]
    .map((f) => document.fonts.load(f).catch(() => null)));
}

export function pickMime() {
  if (typeof MediaRecorder === "undefined") return null;
  const c = ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1.42E01F", "video/mp4;codecs=avc1", "video/mp4",
    "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  return c.find((m) => MediaRecorder.isTypeSupported(m)) || null;
}

export async function exportVideo({ cfg, aspect = "9:16", watermark: wm = false, onProgress }) {
  const mime = pickMime();
  if (!mime) throw new Error("Seu navegador não suporta gravação de vídeo. Use o Chrome, Edge ou Safari atualizado.");
  await ensureFonts();
  const [W, H] = DIMS[aspect] || DIMS["9:16"];
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  const total = cfg.scenes.length * SCENE_S;
  drawFrame(ctx, W, H, 0, cfg, { watermark: wm });
  const stream = canvas.captureStream(FPS);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 14_000_000 });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise((res) => { rec.onstop = res; });
  rec.start(500);
  const t0 = performance.now();
  await new Promise((resolve) => {
    const tick = () => {
      const tt = (performance.now() - t0) / 1000;
      drawFrame(ctx, W, H, Math.min(tt, total - 0.001), cfg, { watermark: wm });
      onProgress?.(Math.min(1, tt / total));
      if (tt >= total + 0.15) resolve(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await stopped;
  stream.getTracks().forEach((tr) => tr.stop());
  const type = mime.split(";")[0];
  return { blob: new Blob(chunks, { type }), ext: type === "video/mp4" ? "mp4" : "webm", width: W, height: H };
}
