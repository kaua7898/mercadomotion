import { Fragment } from "react";

function inline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <strong key={i} className="text-white">{p.slice(2, -2)}</strong> : <Fragment key={i}>{p.replace(/\*([^*]+)\*/g, "$1")}</Fragment>));
}

export default function Markdown({ text }) {
  const lines = (text || "").split("\n");
  return (
    <div className="space-y-2 text-sm leading-relaxed text-[#D6D8E2]">
      {lines.map((l, i) => {
        const t = l.trim();
        if (!t) return <div key={i} className="h-1" />;
        if (t.startsWith("[HEADLINE]") || t.startsWith("[SUBTITULO]")) return null;
        if (t.startsWith("### ")) return <h3 key={i} className="font-display text-base font-semibold text-[#D7FF2F] pt-3">{inline(t.slice(4))}</h3>;
        if (t.startsWith("## ")) return <h2 key={i} className="font-display text-lg font-bold text-white pt-3">{inline(t.slice(3))}</h2>;
        if (t.startsWith("# ")) return <h2 key={i} className="font-display text-xl font-bold text-white pt-2">{inline(t.slice(2))}</h2>;
        if (/^[-*] /.test(t)) return <div key={i} className="flex gap-2 pl-1"><span className="text-[#2EE9C6]">•</span><span>{inline(t.slice(2))}</span></div>;
        if (t === "---") return <hr key={i} className="border-[#24243A]" />;
        return <p key={i}>{inline(t)}</p>;
      })}
    </div>
  );
}

export function extractTags(text) {
  const h = (text || "").match(/\[HEADLINE\]\s*(.+)/);
  const s = (text || "").match(/\[SUBTITULO\]\s*(.+)/);
  return { headline: h ? h[1].trim().replace(/\*/g, "") : "", sub: s ? s[1].trim().replace(/\*/g, "") : "" };
}
