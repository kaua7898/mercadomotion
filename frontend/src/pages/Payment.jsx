import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { http } from "@/lib/api";

export function PaymentSuccess() {
  const [params] = useSearchParams();
  const [state, setState] = useState("checking");
  const { refreshMe } = useApp();
  const navigate = useNavigate();
  const next = (params.get("next") || "").startsWith("/") ? params.get("next") : "/estudio";
  useEffect(() => {
    const id = params.get("session_id");
    let tries = 0, timer;
    const poll = async () => {
      let data;
      try { ({ data } = await http.get(`/payments/status/${id}`)); } catch { return setState("failed"); }
      if (data.payment_status === "paid") { refreshMe(); setState("paid"); timer = setTimeout(() => navigate(next), 1800); return; }
      if (["failed", "expired"].includes(data.payment_status)) return setState(data.payment_status);
      if (++tries < 10) timer = setTimeout(poll, 2000); else setState("pending");
    };
    if (id) poll(); else setState("failed");
    return () => clearTimeout(timer);
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps

  const view = {
    checking: [Loader2, "Confirmando pagamento...", "Isso leva só alguns segundos.", "text-[#D7FF2F] animate-spin"],
    paid: [CheckCircle2, "Pagamento confirmado!", "Download liberado sem marca d'água. Voltando ao Mercado Estúdio...", "text-[#2FE38C]"],
    pending: [Clock, "Ainda processando", "Seu pagamento está sendo processado. Atualize em instantes.", "text-[#FFD23F]"],
    failed: [XCircle, "Não foi possível confirmar", "O pagamento falhou ou não foi encontrado.", "text-[#FF3B5C]"],
    expired: [XCircle, "Sessão expirada", "O checkout expirou. Tente novamente.", "text-[#FF3B5C]"],
  }[state];
  const [Icon, t, d, cls] = view;
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center" data-testid="payment-success-page">
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ease: [0.34, 1.56, 0.64, 1], duration: 0.6 }}>
        <Icon size={64} className={`mx-auto ${cls}`} />
      </motion.div>
      <h1 className="text-3xl font-bold mt-6" data-testid="payment-status-title">{t}</h1>
      <p className="text-[#A7A9B8] mt-2">{d}</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to={next} className="btn-lift h-11 px-5 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold grid place-items-center" data-testid="payment-go-studio">Abrir no Estúdio</Link>
        <Link to="/explorar" className="h-11 px-5 rounded-xl bg-[#151524] border border-[#24243A] grid place-items-center">Continuar explorando</Link>
      </div>
    </div>
  );
}

export function PaymentCancel() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center" data-testid="payment-cancel-page">
      <XCircle size={64} className="mx-auto text-[#A7A9B8]" />
      <h1 className="text-3xl font-bold mt-6">Pagamento cancelado</h1>
      <p className="text-[#A7A9B8] mt-2">Nada foi cobrado. Sua edição continua salva no Estúdio.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to="/estudio" className="btn-lift h-11 px-5 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold grid place-items-center" data-testid="payment-back-studio">Voltar ao Estúdio</Link>
        <Link to="/precos" className="h-11 px-5 rounded-xl bg-[#151524] border border-[#24243A] grid place-items-center">Ver planos</Link>
      </div>
    </div>
  );
}
