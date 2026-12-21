import { useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "sonner";
import { Check, Loader2, Pencil, X } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import MotionPreview from "@/components/motion/MotionPreview";
import ProductForm from "@/components/ProductForm";
import { STATUS } from "@/pages/Creator";
import { useApp } from "@/context/AppContext";
import { brl, errMsg, TYPE_LABEL, useAuthedHttp } from "@/lib/api";

const card = "rounded-2xl bg-[#11111A] border border-[#24243A]";
const ROLE_LABEL = { admin: "Admin", creator: "Criador", member: "Membro" };

export default function Admin() {
  const { me } = useApp();
  const authed = useAuthedHttp();
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [apps, setApps] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [users, setUsers] = useState({ roles: [], users: [] });
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [notes, setNotes] = useState({});

  const load = useCallback(async () => {
    try {
      const [s, p, sa, a, po, u] = await Promise.all([authed("get", "/admin/stats"), authed("get", "/admin/products"), authed("get", "/admin/sales"),
        authed("get", "/admin/applications"), authed("get", "/admin/payouts"), authed("get", "/users")]);
      setStats(s.data); setProducts(p.data); setSales(sa.data); setApps(a.data); setPayouts(po.data); setUsers(u.data);
    } catch (e) { toast.error(errMsg(e)); }
  }, [authed]);
  useEffect(() => { if (me?.role === "admin") load(); }, [me, load]);

  if (me && me.role !== "admin") return <Navigate to="/" replace />;
  if (!me || !stats) return <div className="max-w-7xl mx-auto px-4 py-16"><Loader2 className="animate-spin text-[#D7FF2F]" /></div>;

  const review = async (id, action) => {
    try { await authed("post", `/admin/products/${id}/review`, { action, note: notes[id] || "" }); toast.success(action === "approve" ? "Aprovado e publicado" : action === "reject" ? "Recusado" : "Arquivado"); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  const decide = async (uid, action) => {
    try { await authed("post", `/admin/applications/${uid}`, { action, note: "" }); toast.success(action === "approve" ? "Criador aprovado" : "Solicitação recusada"); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const markPaid = async (cid) => { try { await authed("post", `/admin/payouts/${cid}/mark-paid`); toast.success("Repasse marcado como pago"); load(); } catch (e) { toast.error(errMsg(e)); } };
  const setRole = async (uid, role) => { try { await authed("patch", `/users/${uid}/role`, { role }); toast.success("Papel atualizado"); load(); } catch (e) { toast.error(errMsg(e)); } };
  const save = async (payload) => { await authed("put", `/admin/products/${editing.id}`, payload); toast.success("Item atualizado"); setEditing(null); load(); };

  const pending = products.filter((p) => p.status === "pending");
  const shown = filter === "all" ? products : products.filter((p) => p.status === filter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" data-testid="admin-page">
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Painel administrativo</h1>
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4" data-testid="admin-stats">
        {[["Receita total", brl(stats.revenue_cents)], ["Pedidos pagos", stats.orders], ["Assinaturas ativas", stats.active_subscriptions], ["Repasses pendentes", brl(stats.pending_payout_cents)],
          ["Itens publicados", stats.products], ["Aguardando aprovação", stats.pending_review], ["Solicitações de criador", stats.pending_applications], ["Usuários", stats.users]].map(([l, v]) => (
          <div key={l} className={`${card} p-5`}><div className="text-xs text-[#A7A9B8]">{l}</div><div className="font-display text-2xl font-bold mt-1">{v}</div></div>
        ))}
      </div>
      <div className="mt-4 grid md:grid-cols-2 gap-4">
        <div className={`${card} p-5`} data-testid="admin-sales-by-type">
          <div className="text-sm font-semibold mb-3">Vendas por tipo de modelo</div>
          {(stats.by_type || []).length === 0 ? <p className="text-xs text-[#A7A9B8]">Nenhuma venda avulsa ainda.</p> : stats.by_type.map((r) => (
            <div key={r.type} className="flex items-center justify-between text-sm py-1.5 border-b border-[#24243A] last:border-0">
              <span>{TYPE_LABEL[r.type] || r.type}</span><span className="font-mono text-xs text-[#A7A9B8]">{r.sales} vendas • {brl(r.revenue_cents)}</span>
            </div>
          ))}
        </div>
        <div className={`${card} p-5`} data-testid="admin-sales-by-plan">
          <div className="text-sm font-semibold mb-3">Vendas por plano</div>
          {(stats.by_plan || []).length === 0 ? <p className="text-xs text-[#A7A9B8]">Nenhuma assinatura ainda.</p> : stats.by_plan.map((r) => (
            <div key={r.plan} className="flex items-center justify-between text-sm py-1.5 border-b border-[#24243A] last:border-0">
              <span>{{ mm_mensal: "Plano Mensal", mm_premium: "Plano Premium", mm_premium_upgrade: "Upgrades para Premium" }[r.plan] || r.plan}</span>
              <span className="font-mono text-xs text-[#A7A9B8]">{r.sales} • {r.active} ativas • {brl(r.revenue_cents)}</span>
            </div>
          ))}
        </div>
      </div>

      <Tabs defaultValue="queue" className="mt-8">
        <TabsList className="bg-[#11111A] flex-wrap h-auto">
          <TabsTrigger value="queue" data-testid="admin-tab-queue">Aprovação ({pending.length})</TabsTrigger>
          <TabsTrigger value="products" data-testid="admin-tab-products">Produtos</TabsTrigger>
          <TabsTrigger value="sales" data-testid="admin-tab-sales">Vendas</TabsTrigger>
          <TabsTrigger value="creators" data-testid="admin-tab-creators">Criadores</TabsTrigger>
          <TabsTrigger value="users" data-testid="admin-tab-users">Usuários</TabsTrigger>
        </TabsList>

        <TabsContent value="queue" className="mt-6 space-y-4">
          {pending.length === 0 && <p className="text-[#A7A9B8]" data-testid="admin-queue-empty">Nenhum item aguardando aprovação.</p>}
          {pending.map((p) => (
            <div key={p.id} className={`${card} p-4 grid md:grid-cols-[280px_1fr] gap-5`} data-testid={`admin-queue-item-${p.slug}`}>
              <MotionPreview preview={p.preview} aspect={p.aspects?.[0] || "16:9"} />
              <div className="space-y-2">
                <div className="text-lg font-semibold">{p.title}</div>
                <div className="text-sm text-[#A7A9B8]">{TYPE_LABEL[p.type]} • {p.category} • {brl(p.price_cents)} • por {p.owner_name}</div>
                <p className="text-sm">{p.subtitle}</p>
                <div className="text-xs text-[#A7A9B8]">Arquivos: {p.files?.length ? p.files.map((f) => f.name).join(", ") : "nenhum enviado"}</div>
                <input value={notes[p.id] || ""} onChange={(e) => setNotes({ ...notes, [p.id]: e.target.value })} placeholder="Nota para o criador (opcional)"
                  className="w-full h-10 px-3 rounded-xl bg-[#0B0B10] border border-[#24243A] text-sm" data-testid={`admin-review-note-${p.slug}`} />
                <div className="flex gap-2">
                  <button onClick={() => review(p.id, "approve")} className="h-10 px-4 rounded-xl bg-[#2FE38C] text-[#0B0B10] font-semibold inline-flex items-center gap-1" data-testid="admin-approve-item-button"><Check size={16} /> Aprovar</button>
                  <button onClick={() => review(p.id, "reject")} className="h-10 px-4 rounded-xl bg-[#FF3B5C]/20 text-[#FF8FA3] font-semibold inline-flex items-center gap-1" data-testid="admin-reject-item-button"><X size={16} /> Recusar</button>
                </div>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="products" className="mt-6">
          <div className="flex gap-2 mb-4">
            {["all", "approved", "pending", "rejected", "archived"].map((s) => (
              <button key={s} onClick={() => setFilter(s)} className={`h-9 px-3 rounded-lg text-xs border ${filter === s ? "bg-[#D7FF2F] text-[#0B0B10] border-transparent" : "bg-[#11111A] border-[#24243A]"}`} data-testid={`admin-products-filter-${s}`}>{s === "all" ? "Todos" : STATUS[s][0]}</button>
            ))}
          </div>
          <div className={`${card} overflow-x-auto`}>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-[#A7A9B8] border-b border-[#24243A]"><tr><th className="p-3">Item</th><th className="p-3">Tipo</th><th className="p-3">Dono</th><th className="p-3">Preço</th><th className="p-3">Status</th><th className="p-3">Vendas</th><th className="p-3"></th></tr></thead>
              <tbody>
                {shown.map((p) => (
                  <tr key={p.id} className="border-b border-[#24243A] last:border-0" data-testid={`admin-product-row-${p.slug}`}>
                    <td className="p-3 font-medium">{p.title}</td><td className="p-3">{TYPE_LABEL[p.type]}</td><td className="p-3 text-[#A7A9B8]">{p.owner_name}</td>
                    <td className="p-3">{brl(p.price_cents)}</td><td className="p-3"><span className={`px-2 py-1 rounded-md text-xs ${STATUS[p.status]?.[1]}`}>{STATUS[p.status]?.[0]}</span></td>
                    <td className="p-3">{p.sales}</td>
                    <td className="p-3 text-right whitespace-nowrap space-x-3">
                      {p.status === "approved" && <Link to={`/template/${p.slug}`} className="text-xs text-[#D7FF2F]">Ver</Link>}
                      <button onClick={() => setEditing(p)} className="text-xs inline-flex items-center gap-1" data-testid={`admin-edit-${p.slug}`}><Pencil size={12} /> Editar</button>
                      {p.status === "approved" ? <button onClick={() => review(p.id, "archive")} className="text-xs text-[#A7A9B8]" data-testid={`admin-archive-${p.slug}`}>Arquivar</button>
                        : <button onClick={() => review(p.id, "approve")} className="text-xs text-[#2FE38C]" data-testid={`admin-publish-${p.slug}`}>Publicar</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="sales" className="mt-6">
          <div className={`${card} overflow-x-auto`} data-testid="admin-sales-table">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-[#A7A9B8] border-b border-[#24243A]"><tr><th className="p-3">Data</th><th className="p-3">Cliente</th><th className="p-3">Pedido</th><th className="p-3">Valor</th><th className="p-3">Status</th></tr></thead>
              <tbody>
                {sales.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-[#A7A9B8]">Nenhuma venda ainda.</td></tr>}
                {sales.map((s) => (
                  <tr key={s.session_id} className="border-b border-[#24243A] last:border-0">
                    <td className="p-3 text-xs">{new Date(s.created_at).toLocaleString("pt-BR")}</td><td className="p-3">{s.user_email || s.user_id}</td>
                    <td className="p-3">{s.kind === "subscription" ? `Assinatura ${s.lookup_key === "mm_anual" ? "Anual" : "Mensal"}${s.subscription_status ? ` (${s.subscription_status})` : ""}` : s.items?.map((i) => i.title).join(", ")}</td>
                    <td className="p-3 font-display font-bold">{brl(s.amount_cents)}</td>
                    <td className="p-3"><span className={s.payment_status === "paid" ? "text-[#2FE38C]" : "text-[#A7A9B8]"}>{s.payment_status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="creators" className="mt-6 grid lg:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold mb-3">Solicitações</h3>
            <div className="space-y-3">
              {apps.length === 0 && <p className="text-sm text-[#A7A9B8]">Nenhuma solicitação.</p>}
              {apps.map((a) => (
                <div key={a.user_id} className={`${card} p-4`} data-testid={`admin-application-${a.user_id}`}>
                  <div className="flex justify-between"><b>{a.name}</b><span className="text-xs text-[#A7A9B8]">{a.status}</span></div>
                  <div className="text-xs text-[#A7A9B8]">{a.email} {a.portfolio && <>• <a href={a.portfolio} target="_blank" rel="noreferrer" className="text-[#D7FF2F]">portfólio</a></>}</div>
                  <p className="text-sm mt-2">{a.bio}</p>
                  {a.status === "pending" && (
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => decide(a.user_id, "approve")} className="h-9 px-3 rounded-lg bg-[#2FE38C] text-[#0B0B10] text-sm font-semibold" data-testid="admin-approve-creator-button">Aprovar</button>
                      <button onClick={() => decide(a.user_id, "reject")} className="h-9 px-3 rounded-lg bg-[#FF3B5C]/20 text-[#FF8FA3] text-sm" data-testid="admin-reject-creator-button">Recusar</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="font-semibold mb-3">Repasses pendentes (70%)</h3>
            <div className="space-y-3">
              {payouts.length === 0 && <p className="text-sm text-[#A7A9B8]">Nenhum repasse pendente.</p>}
              {payouts.map((p) => (
                <div key={p.creator_id} className={`${card} p-4 flex items-center justify-between gap-3`} data-testid={`admin-payout-${p.creator_id}`}>
                  <div><b>{p.name || p.creator_id}</b><div className="text-xs text-[#A7A9B8]">{p.email} • Pix: {p.pix_key || "não informado"} • {p.sales} vendas</div></div>
                  <div className="text-right"><div className="font-display font-bold">{brl(p.amount_cents)}</div>
                    <button onClick={() => markPaid(p.creator_id)} className="text-xs text-[#2FE38C]" data-testid="admin-mark-paid-button">Marcar como pago</button></div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="users" className="mt-6">
          <div className={`${card} overflow-x-auto`} data-testid="admin-users-table">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-[#A7A9B8] border-b border-[#24243A]"><tr><th className="p-3">Nome</th><th className="p-3">E-mail</th><th className="p-3">Papel</th></tr></thead>
              <tbody>
                {users.users.map((u) => (
                  <tr key={u.user_id} className="border-b border-[#24243A] last:border-0">
                    <td className="p-3">{u.name}</td><td className="p-3 text-[#A7A9B8]">{u.email}</td>
                    <td className="p-3">
                      <Select value={u.role} onValueChange={(v) => setRole(u.user_id, v)}>
                        <SelectTrigger className="h-9 w-36 rounded-lg bg-[#0B0B10] border-[#24243A]" data-testid={`admin-role-select-${u.user_id}`}><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-[#11111A] border-[#24243A]">{users.roles.map((r) => <SelectItem key={r} value={r}>{ROLE_LABEL[r] || r}</SelectItem>)}</SelectContent>
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-6xl bg-[#11111A] border-[#24243A] max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Editar: {editing?.title}</DialogTitle></DialogHeader>
          {editing && <ProductForm initial={editing} isAdmin onSubmit={save} submitLabel="Salvar alterações" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
