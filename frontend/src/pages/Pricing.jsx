import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Crown, Loader2, Zap } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useApp } from "@/context/AppContext";
import { brl, http } from "@/lib/api";
import { useCheckout } from "@/lib/checkout";

export default function Pricing() {
  const [plans, setPlans] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const { plan } = useApp();
  const { busy, subscribe, upgrade, portal } = useCheckout();
  useEffect(() => { http.get("/payments/plans").then(({ data }) => setPlans(data.plans)).catch(() => setPlans([])); }, []);

  const action = (p) => {
    if (plan === p.lookup_key) return { label: "Seu plano atual", onClick: portal, k: "portal", ghost: true };
    if (plan === "mm_premium" && p.lookup_key === "mm_mensal") return { label: "Incluso no Premium", disabled: true, ghost: true };
    if (plan === "mm_mensal" && p.lookup_key === "mm_premium") return { label: "Fazer upgrade — pague só a diferença", onClick: () => setConfirm(true), k: "upgrade" };
    return { label: `Assinar ${p.name}`, onClick: () => subscribe(p.lookup_key, "/estudio"), k: p.lookup_key };
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14" data-testid="pricing-page">
      <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#D7FF2F]">Planos</span>
      <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mt-2 max-w-2xl">Libere os modelos e deixe a IA editar por você.</h1>
      <p className="text-[#A7A9B8] mt-3 max-w-xl">Sem plano, você paga por vídeo na hora de baixar. Com um plano, os modelos inclusos saem sem marca d'água e o Mercado Prompt fica liberado.</p>
      <div className="mt-10 grid md:grid-cols-2 gap-5">
        {plans === null ? [0, 1].map((i) => <Skeleton key={i} className="h-[420px] rounded-3xl bg-[#11111A]" />) : plans.map((p, i) => {
          const a = action(p), premium = p.lookup_key === "mm_premium";
          return (
            <motion.div key={p.lookup_key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
              data-testid={`pricing-plan-${p.lookup_key}`}
              className={`relative rounded-3xl p-7 border ${premium ? "bg-[#D7FF2F] text-[#0B0B10] border-transparent" : "bg-[#11111A] border-[#24243A]"}`}>
              {p.badge && <span className="absolute top-5 right-5 px-2.5 py-1 rounded-full text-[11px] font-mono uppercase bg-[#0B0B10] text-[#D7FF2F]">{p.badge}</span>}
              <div className="flex items-center gap-2 font-semibold">{premium ? <Crown size={18} /> : <Zap size={18} className="text-[#D7FF2F]" />} {p.name}</div>
              <div className="font-display text-5xl font-bold mt-4" data-testid={`pricing-amount-${p.lookup_key}`}>{brl(p.amount)}<span className="text-base font-medium opacity-70">/mês</span></div>
              <p className={`text-xs mt-1 ${premium ? "opacity-70" : "text-[#A7A9B8]"}`}>Cancele quando quiser</p>
              <ul className="mt-6 space-y-2.5">
                {p.features.map((f) => <li key={f} className="flex items-start gap-2 text-sm"><Check size={16} className={`mt-0.5 shrink-0 ${premium ? "" : "text-[#D7FF2F]"}`} /> {f}</li>)}
              </ul>
              <button onClick={a.onClick} disabled={a.disabled || !!busy} data-testid={`pricing-cta-${p.lookup_key}`}
                className={`btn-lift mt-8 w-full h-12 rounded-xl font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10] ${
                  premium ? (a.ghost ? "bg-[#0B0B10]/10 border border-[#0B0B10]/30" : "bg-[#0B0B10] text-white") : a.ghost ? "bg-[#151524] border border-[#24243A]" : "bg-[#D7FF2F] text-[#0B0B10]"}`}>
                {busy && busy === a.k && <Loader2 size={16} className="animate-spin" />} {a.label}
              </button>
            </motion.div>
          );
        })}
      </div>
      <p className="text-xs text-[#6B6D80] mt-6">Pagamento seguro via Stripe (modo de teste). Upgrade do Mensal para o Premium cobra apenas a diferença proporcional ao período restante.</p>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="bg-[#11111A] border-[#24243A]" data-testid="upgrade-confirm-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Passar para o Plano Premium?</AlertDialogTitle>
            <AlertDialogDescription className="text-[#A7A9B8]">Você paga agora só a diferença proporcional ao período restante, no cartão da assinatura. Os mockups e o Mercado Prompt ilimitado são liberados na hora.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-[#151524] border-[#24243A]" data-testid="upgrade-cancel-button">Agora não</AlertDialogCancel>
            <AlertDialogAction onClick={upgrade} className="bg-[#D7FF2F] text-[#0B0B10] hover:bg-[#D7FF2F]/90" data-testid="upgrade-confirm-button">Confirmar upgrade</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
