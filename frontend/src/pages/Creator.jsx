import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Clock, Loader2, Pencil, Plus, Wallet } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ProductForm from "@/components/ProductForm";
import { useApp } from "@/context/AppContext";
import { brl, errMsg, TYPE_LABEL, useAuthedHttp } from "@/lib/api";

export const STATUS = {
  pending: ["Em análise", "bg-[#FFD23F]/15 text-[#FFD23F]"], approved: ["Publicado", "bg-[#2FE38C]/15 text-[#2FE38C]"],
  rejected: ["Recusado", "bg-[#FF3B5C]/15 text-[#FF8FA3]"], archived: ["Arquivado", "bg-white/10 text-[#A7A9B8]"],
};

function Apply({ me, refreshMe }) {
  const authed = useAuthedHttp();
  const [f, setF] = useState({ bio: "", portfolio: "", pix_key: "" });
  const [busy, setBusy] = useState(false);
  const app = me?.creator_application;
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await authed("post", "/creator/apply", f); toast.success("Solicitação enviada!"); refreshMe(); } catch (e2) { toast.error(errMsg(e2)); } finally { setBusy(false); }
  };
  if (app?.status === "pending") return (
    <div className="rounded-3xl p-10 bg-[#11111A] border border-[#24243A] text-center" data-testid="creator-application-pending">
      <Clock size={40} className="mx-auto text-[#FFD23F]" />
      <h2 className="text-2xl font-bold mt-4">Solicitação em análise</h2>
      <p className="text-[#A7A9B8] mt-2">Nossa equipe vai revisar seu perfil. Assim que aprovado, você poderá publicar templates aqui.</p>
    </div>
  );
  const cls = "mt-1 w-full px-3 py-2 rounded-xl bg-[#0B0B10] border border-[#24243A] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/60";
  return (
    <div className="grid lg:grid-cols-2 gap-8 items-start">
      <div className="rounded-3xl p-8 bg-[#FF5A1F] text-[#0B0B10]">
        <h2 className="font-display text-4xl font-bold tracking-tight">Venda no mercadomotion.ai</h2>
        <ul className="mt-6 space-y-3 font-medium">
          <li>• Fique com 70% de cada venda</li><li>• Prévia animada automática no marketplace</li><li>• Repasse via Pix</li><li>• Painel com vendas e ganhos</li>
        </ul>
        {app?.status === "rejected" && <p className="mt-6 text-sm bg-[#0B0B10] text-[#FF8FA3] rounded-xl p-3">Sua solicitação anterior não foi aprovada{app.note ? `: ${app.note}` : "."} Você pode enviar novamente.</p>}
      </div>
      <form onSubmit={send} className="rounded-3xl p-8 bg-[#11111A] border border-[#24243A] space-y-4" data-testid="creator-apply-form">
        <label className="block"><span className="text-xs text-[#A7A9B8]">Sobre você e seu trabalho</span><textarea required minLength={10} rows={4} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} className={cls} data-testid="creator-apply-bio" /></label>
        <label className="block"><span className="text-xs text-[#A7A9B8]">Portfólio (link)</span><input value={f.portfolio} onChange={(e) => setF({ ...f, portfolio: e.target.value })} className={cls} data-testid="creator-apply-portfolio" /></label>
        <label className="block"><span className="text-xs text-[#A7A9B8]">Chave Pix para repasses</span><input value={f.pix_key} onChange={(e) => setF({ ...f, pix_key: e.target.value })} className={cls} data-testid="creator-apply-pix" /></label>
        <button disabled={busy} className="btn-lift w-full h-12 rounded-xl bg-[#FF5A1F] text-[#0B0B10] font-semibold inline-flex items-center justify-center gap-2" data-testid="creator-apply-submit">
          {busy && <Loader2 size={16} className="animate-spin" />} Solicitar acesso de criador
        </button>
      </form>
    </div>
  );
}

export default function Creator() {
  const { me, refreshMe } = useApp();
  const authed = useAuthedHttp();
  const [items, setItems] = useState(null);
  const [earn, setEarn] = useState(null);
  const [editing, setEditing] = useState(null);
  const isCreator = me && ["creator", "admin"].includes(me.role);

  const load = useCallback(async () => {
    if (!isCreator) return;
    try {
      const [a, b] = await Promise.all([authed("get", "/creator/products"), authed("get", "/creator/earnings")]);
      setItems(a.data); setEarn(b.data);
    } catch (e) { toast.error(errMsg(e)); }
  }, [isCreator, authed]);
  useEffect(() => { load(); }, [load]);

  const save = async (payload) => {
    if (editing === "new") await authed("post", "/creator/products", payload);
    else await authed("put", `/creator/products/${editing.id}`, payload);
    toast.success(me.role === "admin" ? "Item publicado" : "Enviado para aprovação");
    setEditing(null); load();
  };

  if (!me) return <div className="max-w-7xl mx-auto px-4 py-16"><Loader2 className="animate-spin text-[#D7FF2F]" /></div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" data-testid="creator-page">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#FF5A1F]">Painel do criador</span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mt-2">{isCreator ? "Seus templates" : "Torne-se criador"}</h1>
        </div>
        {isCreator && <button onClick={() => setEditing("new")} className="btn-lift h-11 px-5 rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold inline-flex items-center gap-2" data-testid="creator-new-item-button"><Plus size={18} /> Novo item</button>}
      </div>

      {!isCreator ? <Apply me={me} refreshMe={refreshMe} /> : (
        <>
          <div className="grid sm:grid-cols-4 gap-4" data-testid="creator-stats">
            {[["Ganhos a receber", brl(earn?.pending_cents)], ["Já repassado", brl(earn?.paid_cents)], ["Vendas", earn?.sales ?? 0], ["Sua comissão", `${Math.round((earn?.share || 0.7) * 100)}%`]].map(([l, v]) => (
              <div key={l} className="rounded-2xl p-5 bg-[#11111A] border border-[#24243A]"><div className="text-xs text-[#A7A9B8]">{l}</div><div className="font-display text-2xl font-bold mt-1">{v}</div></div>
            ))}
          </div>
          <div className="mt-8 rounded-2xl bg-[#11111A] border border-[#24243A] overflow-x-auto" data-testid="creator-items-table">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-[#A7A9B8] border-b border-[#24243A]"><tr><th className="p-4">Item</th><th className="p-4">Tipo</th><th className="p-4">Preço</th><th className="p-4">Status</th><th className="p-4">Vendas</th><th className="p-4"></th></tr></thead>
              <tbody>
                {items?.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-[#A7A9B8]">Nenhum item ainda. Clique em “Novo item”.</td></tr>}
                {items?.map((p) => (
                  <tr key={p.id} className="border-b border-[#24243A] last:border-0" data-testid={`creator-item-row-${p.slug}`}>
                    <td className="p-4"><div className="font-medium">{p.title}</div>{p.review_note && <div className="text-xs text-[#FF8FA3] mt-1">Nota: {p.review_note}</div>}</td>
                    <td className="p-4">{TYPE_LABEL[p.type]}</td>
                    <td className="p-4">{brl(p.price_cents)}</td>
                    <td className="p-4"><span className={`px-2 py-1 rounded-md text-xs ${STATUS[p.status]?.[1]}`}>{STATUS[p.status]?.[0]}</span></td>
                    <td className="p-4">{p.sales}</td>
                    <td className="p-4 text-right whitespace-nowrap">
                      {p.status === "approved" && <Link to={`/template/${p.slug}`} className="text-xs text-[#D7FF2F] mr-3">Ver</Link>}
                      <button onClick={() => setEditing(p)} className="inline-flex items-center gap-1 text-xs" data-testid={`creator-edit-${p.slug}`}><Pencil size={12} /> Editar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {earn?.rows?.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-bold mb-3 flex items-center gap-2"><Wallet size={18} /> Extrato</h2>
              <div className="rounded-2xl bg-[#11111A] border border-[#24243A] divide-y divide-[#24243A]">
                {earn.rows.map((r, i) => (
                  <div key={i} className="p-4 flex justify-between text-sm"><span>{r.title} <span className="text-xs text-[#A7A9B8]">• {new Date(r.created_at).toLocaleDateString("pt-BR")}</span></span>
                    <span className="font-display font-bold">{brl(r.amount_cents)} <span className={`text-xs ml-2 ${r.status === "paid" ? "text-[#2FE38C]" : "text-[#FFD23F]"}`}>{r.status === "paid" ? "repassado" : "a receber"}</span></span></div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-6xl bg-[#11111A] border-[#24243A] max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing === "new" ? "Novo item" : `Editar: ${editing?.title}`}</DialogTitle></DialogHeader>
          {editing && <ProductForm initial={editing === "new" ? null : editing} isAdmin={me.role === "admin"} onSubmit={save}
            submitLabel={me.role === "admin" ? "Publicar" : "Enviar para aprovação"} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
