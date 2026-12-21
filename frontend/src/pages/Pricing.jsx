import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { toast } from "sonner";
import { Check, Loader2, X, Zap } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { brl, errMsg, http, useAuthedHttp } from "@/lib/api";

const ROWS = [
  ["Downloads de todos os templates", true, false],
  ["Todos os packs e plugins/scripts", true, false],
  ["Roteiro com IA", "Ilimitado", "3 por dia"],
  ["Novos templates semanais", true, false],
  ["Licença comercial", true, true],
  ["Ferramentas externas", "Compra à parte", "Compra à parte"],
];

export default function Pricing() {
  const [plans, setPlans] = useState([]);
  const [busy, setBusy] = useState(null);
  const { isSignedIn } = useAuth();
  const authed = useAuthedHttp();
  const { me } = useApp();
  const navigate = useNavigate();

  useEffect(() => { http.get("/payments/plans").then(({ data }) => setPlans(data.plans)).catch(() => {}); }, []);

  const subscribe = async (key) => {
    if (!isSignedIn) { navigate("/sign-in"); return; }
    setBusy(key);
    try {
      const { data } = await authed("post", "/payments/checkout", { lookup_key: key, origin_url: window.location.origin });
      window.location.href = data.checkout_url;
    } catch (e) { toast.error(errMsg(e)); setBusy(null); }
  };
  const portal = async () => {
    setBusy("portal");
    try { const { data } = await authed("post", "/payments/portal", { origin_url: window.location.origin }); window.location.href = data.url; }
    catch (e) { toast.error(errMsg(e)); setBusy(null); }
  };
  const active = me?.subscription?.active;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14" data-testid="pricing-page">
      <div className="text-center max-w-2xl mx-auto">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#D7FF2F]">Planos</span>
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight mt-3">Um plano. Motion ilimitado.</h1>
        <p className="text-[#A7A9B8] mt-4">Assine e baixe todo o catálogo, ou compre itens avulsos que ficam seus para sempre.</p>
      </div>
      {active && (
        <div className="mt-10 rounded-2xl p-5 bg-[#11111A] border border-[#2FE38C]/40 flex flex-wrap items-center justify-between gap-4" data-testid="pricing-active-banner">
          <div><b className="text-[#2FE38C]">Você é assinante Ilimitado.</b> <span className="text-[#A7A9B8] text-sm">Plano: {me.subscription.plan === "mm_anual" ? "Anual" : "Mensal"}</span></div>
          <button onClick={portal} disabled={busy === "portal"} className="h-10 px-4 rounded-xl bg-[#151524] border border-[#24243A] text-sm" data-testid="pricing-manage-button">
            {busy === "portal" ? <Loader2 size={16} className="animate-spin" /> : "Gerenciar assinatura"}
          </button>
        </div>
      )}
      <div className="mt-12 grid md:grid-cols-3 gap-5">
        <div className="rounded-3xl p-7 bg-[#11111A] border border-[#24243A] flex flex-col" data-testid="plan-card-avulso">
          <div className="text-sm font-semibold">Avulso</div>
          <div className="font-display text-5xl font-bold mt-4">R$ 0<span className="text-base font-medium text-[#A7A9B8]">/mês</span></div>
          <p className="text-sm text-[#A7A9B8] mt-2">Pague só pelo que usar. Itens a partir de R$ 24.</p>
          <Link to="/explorar" className="btn-lift mt-auto pt-0 h-12 rounded-xl bg-[#151524] border border-[#24243A] font-semibold grid place-items-center mt-8" data-testid="plan-avulso-button">Explorar catálogo</Link>
        </div>
        {plans.map((p) => (
          <div key={p.lookup_key} data-testid={`plan-card-${p.lookup_key}`}
            className={`relative rounded-3xl p-7 flex flex-col border ${p.badge ? "bg-[#D7FF2F] text-[#0B0B10] border-transparent glow-lime" : "bg-[#11111A] border-[#24243A]"}`}>
            {p.badge && <span className="absolute -top-3 right-6 px-3 py-1 rounded-full bg-[#FF5A1F] text-white text-xs font-semibold">{p.badge}</span>}
            <div className="text-sm font-semibold">{p.name}</div>
            <div className="font-display text-5xl font-bold mt-4" data-testid={`plan-price-${p.lookup_key}`}>{brl(p.per_month)}<span className="text-base font-medium opacity-70">/mês</span></div>
            <p className="text-sm mt-2 opacity-75">{p.interval === "year" ? `Cobrado ${brl(p.amount)} por ano` : "Cobrado mensalmente • cancele quando quiser"}</p>
            <ul className="mt-6 space-y-2 text-sm">
              {["Downloads ilimitados", "Todos os packs e plugins", "Roteiro IA ilimitado", "Licença comercial"].map((f) => <li key={f} className="flex gap-2"><Check size={16} /> {f}</li>)}
            </ul>
            <button onClick={() => subscribe(p.lookup_key)} disabled={!!busy || active} data-testid={`pricing-select-plan-button-${p.lookup_key}`}
              className={`btn-lift mt-8 h-12 rounded-xl font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 ${p.badge ? "bg-[#0B0B10] text-white" : "bg-[#D7FF2F] text-[#0B0B10]"}`}>
              {busy === p.lookup_key ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} />} {active ? "Plano ativo" : "Assinar agora"}
            </button>
          </div>
        ))}
      </div>
      <div className="mt-14 rounded-3xl bg-[#11111A] border border-[#24243A] overflow-hidden">
        <div className="grid grid-cols-3 p-4 text-sm font-semibold border-b border-[#24243A]"><span>Recurso</span><span className="text-center text-[#D7FF2F]">Ilimitado</span><span className="text-center">Avulso</span></div>
        {ROWS.map(([f, a, b]) => (
          <div key={f} className="grid grid-cols-3 p-4 text-sm border-b border-[#24243A] last:border-0">
            <span className="text-[#A7A9B8]">{f}</span>
            {[a, b].map((v, i) => <span key={i} className="text-center">{v === true ? <Check size={16} className="inline text-[#D7FF2F]" /> : v === false ? <X size={16} className="inline text-[#6B6D80]" /> : v}</span>)}
          </div>
        ))}
      </div>
      <p className="text-center text-xs text-[#6B6D80] mt-6">Pagamento seguro pelo Stripe. Cobrança em reais.</p>
    </div>
  );
}
