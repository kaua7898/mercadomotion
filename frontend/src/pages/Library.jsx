import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { CreditCard, Download, KeyRound, Library as LibIcon, Loader2, Zap } from "lucide-react";
import MotionPreview from "@/components/motion/MotionPreview";
import { useApp } from "@/context/AppContext";
import { blobErr, brl, downloadBlob, errMsg, TYPE_LABEL, useAuthedHttp } from "@/lib/api";

export default function Library() {
  const authed = useAuthedHttp();
  const { me } = useApp();
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(null);

  useEffect(() => { authed("get", "/library").then(({ data }) => setData(data)).catch((e) => { toast.error(errMsg(e)); setData({ items: [], orders: [], downloads: [], subscription: {} }); }); }, [authed, me]);

  const dl = async (p) => {
    setBusy(p.id);
    try { await downloadBlob(authed, p); toast.success("Download iniciado"); } catch (e) { toast.error(await blobErr(e)); } finally { setBusy(null); }
  };
  const portal = async () => {
    setBusy("portal");
    try { const { data } = await authed("post", "/payments/portal", { origin_url: window.location.origin }); window.location.href = data.url; }
    catch (e) { toast.error(errMsg(e)); setBusy(null); }
  };

  if (!data) return <div className="max-w-7xl mx-auto px-4 py-16"><Loader2 className="animate-spin text-[#D7FF2F]" /></div>;
  const sub = data.subscription;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" data-testid="library-page">
      <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">Minha biblioteca</h1>
      <p className="text-[#A7A9B8] mt-2">Olá, {me?.name || "criador"}. Seus itens, acessos e pedidos.</p>

      <div className={`mt-8 rounded-3xl p-6 border flex flex-wrap items-center justify-between gap-4 ${sub?.active ? "bg-[#D7FF2F] text-[#0B0B10] border-transparent" : "bg-[#11111A] border-[#24243A]"}`} data-testid="library-subscription-card">
        <div className="flex items-center gap-3">
          <Zap size={28} />
          <div>
            <div className="font-display text-xl font-bold">{sub?.active ? `Ilimitado ${sub.plan === "mm_anual" ? "Anual" : "Mensal"} ativo` : "Sem assinatura ativa"}</div>
            <div className="text-sm opacity-75">{sub?.active ? "Todos os templates, packs e plugins liberados para download." : "Assine para baixar todo o catálogo sem pagar por item."}</div>
          </div>
        </div>
        {sub?.active ? (
          <div className="flex gap-2">
            <Link to="/explorar" className="h-11 px-4 rounded-xl bg-[#0B0B10] text-white font-semibold grid place-items-center" data-testid="library-explore-button">Baixar do catálogo</Link>
            <button onClick={portal} disabled={busy === "portal"} className="h-11 px-4 rounded-xl border border-[#0B0B10]/30 font-semibold inline-flex items-center gap-2" data-testid="library-manage-subscription-button">
              {busy === "portal" ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />} Gerenciar
            </button>
          </div>
        ) : (
          <Link to="/precos" className="btn-lift h-11 px-5 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold grid place-items-center" data-testid="library-subscribe-button">Ver planos</Link>
        )}
      </div>

      <h2 className="text-2xl font-bold mt-12 mb-4">Itens comprados ({data.items.length})</h2>
      {data.items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#24243A] p-10 text-center" data-testid="library-empty">
          <LibIcon size={36} className="mx-auto text-[#6B6D80]" />
          <p className="mt-3 font-semibold">Nenhuma compra ainda</p>
          <Link to="/explorar" className="text-sm text-[#D7FF2F] mt-2 inline-block">Explorar templates</Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="library-items">
          {data.items.map((p) => (
            <div key={p.id} className="rounded-2xl bg-[#11111A] border border-[#24243A] overflow-hidden" data-testid={`library-item-${p.slug}`}>
              <Link to={`/template/${p.slug}`}><MotionPreview preview={p.preview} compact playing={false} rounded={false} /></Link>
              <div className="p-4 space-y-3">
                <div>
                  <div className="font-semibold">{p.title}</div>
                  <div className="text-xs text-[#A7A9B8]">{TYPE_LABEL[p.type]} • comprado em {new Date(p.purchased_at).toLocaleDateString("pt-BR")}</div>
                </div>
                {p.type === "tool" ? (
                  <div className="rounded-xl p-3 bg-[#0B0B10] border border-[#2FE38C]/40 text-sm" data-testid={`library-delivery-${p.slug}`}>
                    <div className="flex items-center gap-2 font-semibold text-[#2FE38C] mb-1"><KeyRound size={14} /> Acesso</div>
                    <p className="text-[#A7A9B8] whitespace-pre-line text-xs">{p.delivery}</p>
                  </div>
                ) : (
                  <button onClick={() => dl(p)} disabled={busy === p.id} data-testid={`library-download-${p.slug}`}
                    className="btn-lift w-full h-10 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
                    {busy === p.id ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Baixar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6 mt-12">
        <div>
          <h2 className="text-xl font-bold mb-3">Pedidos</h2>
          <div className="rounded-2xl bg-[#11111A] border border-[#24243A] divide-y divide-[#24243A]" data-testid="library-orders">
            {data.orders.length === 0 && <p className="p-4 text-sm text-[#A7A9B8]">Nenhum pedido.</p>}
            {data.orders.map((o) => (
              <div key={o.session_id} className="p-4 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-medium truncate">{o.kind === "subscription" ? `Assinatura ${o.lookup_key === "mm_anual" ? "Anual" : "Mensal"}` : o.items.map((i) => i.title).join(", ")}</div>
                  <div className="text-xs text-[#A7A9B8]">{new Date(o.created_at).toLocaleString("pt-BR")}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-display font-bold">{brl(o.amount_cents)}</div>
                  <div className={`text-xs ${o.payment_status === "paid" ? "text-[#2FE38C]" : "text-[#A7A9B8]"}`}>{o.payment_status === "paid" ? "Pago" : o.payment_status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-xl font-bold mb-3">Downloads recentes</h2>
          <div className="rounded-2xl bg-[#11111A] border border-[#24243A] divide-y divide-[#24243A]">
            {data.downloads.length === 0 && <p className="p-4 text-sm text-[#A7A9B8]">Nenhum download ainda.</p>}
            {data.downloads.map((d, i) => (
              <div key={i} className="p-4 flex justify-between text-sm"><span>{d.title}</span><span className="text-xs text-[#A7A9B8]">{new Date(d.created_at).toLocaleString("pt-BR")}</span></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
