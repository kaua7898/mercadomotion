import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Crown, Film, Lock, Sparkles, Wand2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import MotionPreview from "@/components/motion/MotionPreview";
import { useApp } from "@/context/AppContext";
import { errMsg, PLAN_NAME, TYPE_LABEL, useAuthedHttp } from "@/lib/api";

export default function MyVideos() {
  const authed = useAuthedHttp();
  const { me, plan } = useApp();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const load = useCallback(() => {
    setErr(null);
    authed("get", "/studio/videos").then(({ data }) => setData(data)).catch((e) => setErr(errMsg(e)));
  }, [authed]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" data-testid="my-videos-page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#D7FF2F]">Mercado Estúdio</span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mt-2">Meus vídeos</h1>
          <p className="text-[#A7A9B8] mt-2">Modelos liberados e edições salvas. Abra para editar e baixar de novo quando quiser.</p>
        </div>
        <div className="rounded-2xl px-4 py-3 bg-[#11111A] border border-[#24243A] flex items-center gap-3" data-testid="my-videos-plan">
          {plan ? <Crown size={18} className="text-[#FFD23F]" /> : <Lock size={18} className="text-[#A7A9B8]" />}
          <div>
            <div className="text-sm font-semibold">{plan ? PLAN_NAME[plan] : "Sem plano"}</div>
            <div className="text-xs text-[#A7A9B8]">{plan ? (plan === "mm_premium" ? "Tudo liberado" : "Mockups por vídeo") : "Pague por vídeo ou assine"}</div>
          </div>
          <Link to="/precos" className="ml-2 text-xs text-[#D7FF2F] hover:underline" data-testid="my-videos-plans-link">{plan === "mm_premium" ? "Gerenciar" : plan ? "Upgrade" : "Ver planos"}</Link>
        </div>
      </div>

      {err && (
        <div className="mt-10 rounded-2xl p-6 border border-[#FF3B5C]/40 bg-[#FF3B5C]/5" data-testid="my-videos-error">
          <p>{err}</p><button onClick={load} className="mt-3 h-10 px-4 rounded-xl bg-[#151524] border border-[#24243A] text-sm">Tentar de novo</button>
        </div>
      )}
      {!err && data === null && <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-video rounded-2xl bg-[#11111A]" />)}</div>}
      {data && data.items.length === 0 && (
        <div className="mt-10 rounded-3xl border border-dashed border-[#24243A] p-12" data-testid="my-videos-empty">
          <Film size={32} className="text-[#D7FF2F]" />
          <p className="text-lg font-semibold mt-4">Nenhum vídeo ainda</p>
          <p className="text-sm text-[#A7A9B8] mt-1">Escolha um modelo, edite no Estúdio e ele aparece aqui.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/explorar" className="btn-lift h-11 px-5 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold inline-flex items-center gap-2" data-testid="my-videos-explore-button"><Wand2 size={16} /> Escolher um modelo</Link>
            <Link to="/mercado-prompt" className="h-11 px-5 rounded-xl bg-[#151524] border border-[#24243A] inline-flex items-center gap-2"><Sparkles size={16} className="text-[#2EE9C6]" /> Mercado Prompt</Link>
          </div>
        </div>
      )}
      {data && data.items.length > 0 && (
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="my-videos-grid">
          {data.items.map((it) => (
            <div key={it.product.id} className="rounded-2xl bg-[#11111A] border border-[#24243A] overflow-hidden" data-testid={`my-video-${it.product.slug}`}>
              <MotionPreview preview={it.product.preview} type={it.product.type} edits={it.edits} aspect="16:9" playing={false} compact rounded={false} />
              <div className="p-4">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#151524] border border-[#24243A]">{TYPE_LABEL[it.product.type]}</span>
                  {it.can_export
                    ? <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#2FE38C]/10 text-[#2FE38C] inline-flex items-center gap-1"><Check size={10} /> {it.owned ? "Comprado" : "No plano"}</span>
                    : <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#FFD23F]/10 text-[#FFD23F] inline-flex items-center gap-1"><Lock size={10} /> Rascunho</span>}
                </div>
                <h3 className="font-semibold mt-2 truncate">{it.product.title}</h3>
                <p className="text-xs text-[#A7A9B8] mt-0.5">{it.edits?.aspect || "9:16"} • {it.exports || 0} download(s)</p>
                <Link to={`/estudio/${it.product.slug}`} data-testid={`my-video-open-${it.product.slug}`}
                  className="btn-lift mt-4 w-full h-10 rounded-xl bg-[#D7FF2F] text-[#0B0B10] text-sm font-semibold inline-flex items-center justify-center gap-2">
                  <Wand2 size={15} /> {it.can_export ? "Editar e baixar" : "Continuar editando"}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
      {me && <p className="text-xs text-[#6B6D80] mt-8">Conta: {me.email}</p>}
    </div>
  );
}
