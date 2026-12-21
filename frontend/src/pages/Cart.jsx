import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { toast } from "sonner";
import { Loader2, Lock, ShoppingBag, Trash2 } from "lucide-react";
import MotionPreview from "@/components/motion/MotionPreview";
import { useApp } from "@/context/AppContext";
import { brl, errMsg, TYPE_LABEL, useAuthedHttp } from "@/lib/api";

export default function Cart() {
  const { cart, removeFromCart, me } = useApp();
  const { isSignedIn } = useAuth();
  const authed = useAuthedHttp();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const total = cart.reduce((s, x) => s + x.price_cents, 0);

  const checkout = async () => {
    if (!isSignedIn) { toast("Entre na sua conta para finalizar a compra"); navigate("/sign-in"); return; }
    setBusy(true);
    try {
      const { data } = await authed("post", "/payments/checkout-cart", { product_ids: cart.map((c) => c.id), origin_url: window.location.origin });
      window.location.href = data.checkout_url;
    } catch (e) { toast.error(errMsg(e)); setBusy(false); }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12" data-testid="cart-page">
      <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">Carrinho</h1>
      {cart.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-[#24243A] p-14 text-center" data-testid="cart-empty">
          <ShoppingBag size={40} className="mx-auto text-[#6B6D80]" />
          <p className="mt-4 text-lg font-semibold">Seu carrinho está vazio</p>
          <Link to="/explorar" className="btn-lift mt-6 inline-flex h-11 items-center px-5 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold" data-testid="cart-explore-button">Explorar templates</Link>
        </div>
      ) : (
        <div className="mt-8 grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {cart.map((x) => (
              <div key={x.id} className="flex gap-4 items-center rounded-2xl p-3 bg-[#11111A] border border-[#24243A]" data-testid={`cart-item-${x.slug}`}>
                <Link to={`/template/${x.slug}`} className="w-36 shrink-0"><MotionPreview preview={x.preview} compact playing={false} /></Link>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{x.title}</div>
                  <div className="text-xs text-[#A7A9B8]">{TYPE_LABEL[x.type]} • {x.category}</div>
                </div>
                <div className="font-display font-bold">{brl(x.price_cents)}</div>
                <button onClick={() => removeFromCart(x.id)} className="h-9 w-9 grid place-items-center rounded-lg hover:bg-white/5 text-[#A7A9B8]" data-testid={`cart-remove-${x.slug}`} aria-label="Remover"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
          <div className="rounded-3xl p-6 bg-[#11111A] border border-[#24243A] h-fit space-y-4">
            <div className="flex justify-between text-sm text-[#A7A9B8]"><span>{cart.length} itens</span><span>{brl(total)}</span></div>
            <div className="flex justify-between font-display text-2xl font-bold"><span>Total</span><span data-testid="cart-total">{brl(total)}</span></div>
            <button onClick={checkout} disabled={busy} data-testid="cart-checkout-button"
              className="btn-lift w-full h-12 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
              {busy ? <Loader2 size={18} className="animate-spin" /> : <Lock size={16} />} Finalizar compra
            </button>
            <p className="text-xs text-[#6B6D80]">Pagamento seguro pelo Stripe. Itens comprados ficam na sua Biblioteca para sempre.</p>
            {!me?.subscription?.active && <Link to="/precos" className="block text-xs text-[#D7FF2F] hover:underline">Dica: com o Ilimitado você baixa templates, packs e plugins sem pagar por item.</Link>}
          </div>
        </div>
      )}
    </div>
  );
}
