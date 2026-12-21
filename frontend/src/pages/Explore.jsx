import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ProductCard, { CardSkeleton } from "@/components/ProductCard";
import { http } from "@/lib/api";

const TABS = [["", "Todos"], ["template", "Templates"], ["pack", "Packs"], ["plugin", "Plugins & Scripts"], ["tool", "Ferramentas"], ["plugin,tool", "Plugins + Ferramentas"]];

export default function Explore({ presetType = "", title = "Explorar marketplace", eyebrow = "Catálogo" }) {
  const [params, setParams] = useSearchParams();
  const type = params.get("type") ?? presetType;
  const category = params.get("category") || "";
  const aspect = params.get("aspect") || "";
  const sort = params.get("sort") || "featured";
  const q = params.get("q") || "";
  const page = Number(params.get("page") || 1);
  const [qInput, setQInput] = useState(q);
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);

  useEffect(() => { setQInput(q); }, [q]);
  useEffect(() => { http.get("/catalog/meta").then(({ data }) => setMeta(data)).catch(() => {}); }, []);
  useEffect(() => {
    setData(null);
    const p = { sort, page, limit: 24 };
    if (type) p.type = type;
    if (category) p.category = category;
    if (aspect) p.aspect = aspect;
    if (q) p.q = q;
    http.get("/products", { params: p }).then(({ data }) => setData(data)).catch(() => setData({ items: [], total: 0, pages: 1 }));
  }, [type, category, aspect, sort, q, page]);

  const set = (k, v) => {
    const n = new URLSearchParams(params);
    if (v) n.set(k, v); else n.delete(k);
    if (k !== "page") n.delete("page");
    setParams(n);
  };
  const tabs = presetType ? TABS.filter(([k]) => presetType.split(",").includes(k) || k === presetType) : TABS.filter(([k]) => k !== "plugin,tool");

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" data-testid="explore-page">
      <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#D7FF2F]">{eyebrow}</span>
      <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mt-2">{title}</h1>
      <p className="text-[#A7A9B8] mt-3">{data ? `${data.total} itens encontrados` : "Carregando..."} • passe o mouse para ver a prévia animada</p>

      <div className="mt-8 flex flex-wrap gap-2">
        {tabs.map(([k, label]) => (
          <button key={k || "all"} onClick={() => set("type", k)} data-testid={`explore-type-tab-${k || "all"}`}
            className={`btn-lift h-10 px-4 rounded-xl text-sm font-medium border ${type === k ? "bg-[#D7FF2F] text-[#0B0B10] border-transparent" : "bg-[#11111A] border-[#24243A] text-[#A7A9B8] hover:text-white"}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
        <form onSubmit={(e) => { e.preventDefault(); set("q", qInput.trim()); }} className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A7A9B8]" />
          <input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Buscar por título, tag ou categoria" data-testid="explore-search-input"
            className="w-full h-11 pl-9 pr-10 rounded-xl bg-[#11111A] border border-[#24243A] text-sm focus:outline-none focus:ring-2 focus:ring-[#D7FF2F]/60" />
          {q && <button type="button" onClick={() => set("q", "")} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A7A9B8]" data-testid="explore-clear-search"><X size={16} /></button>}
        </form>
        <Select value={category || "all"} onValueChange={(v) => set("category", v === "all" ? "" : v)}>
          <SelectTrigger className="h-11 md:w-56 rounded-xl bg-[#11111A] border-[#24243A]" data-testid="explore-filters-category-select"><SelectValue placeholder="Categoria" /></SelectTrigger>
          <SelectContent className="bg-[#11111A] border-[#24243A]">
            <SelectItem value="all">Todas as categorias</SelectItem>
            {meta?.categories.map((c) => <SelectItem key={c.name} value={c.name}>{c.name} ({c.count})</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={aspect || "all"} onValueChange={(v) => set("aspect", v === "all" ? "" : v)}>
          <SelectTrigger className="h-11 md:w-40 rounded-xl bg-[#11111A] border-[#24243A]" data-testid="explore-filters-aspect-select"><SelectValue placeholder="Formato" /></SelectTrigger>
          <SelectContent className="bg-[#11111A] border-[#24243A]">
            <SelectItem value="all">Todos formatos</SelectItem>
            {["16:9", "9:16", "1:1"].map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => set("sort", v)}>
          <SelectTrigger className="h-11 md:w-44 rounded-xl bg-[#11111A] border-[#24243A]" data-testid="explore-filters-sort-select"><SlidersHorizontal size={14} className="mr-1" /><SelectValue /></SelectTrigger>
          <SelectContent className="bg-[#11111A] border-[#24243A]">
            <SelectItem value="featured">Destaques</SelectItem>
            <SelectItem value="popular">Mais vendidos</SelectItem>
            <SelectItem value="new">Mais novos</SelectItem>
            <SelectItem value="price_asc">Menor preço</SelectItem>
            <SelectItem value="price_desc">Maior preço</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5" data-testid="explore-grid">
        {data === null ? Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)
          : data.items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
      </div>
      {data && data.items.length === 0 && (
        <div className="mt-10 rounded-3xl border border-dashed border-[#24243A] p-12 text-center" data-testid="explore-empty">
          <p className="text-lg font-semibold">Nada encontrado</p>
          <p className="text-sm text-[#A7A9B8] mt-1">Tente outra busca ou limpe os filtros.</p>
          <button onClick={() => setParams(new URLSearchParams())} className="mt-4 h-10 px-4 rounded-xl bg-[#151524] border border-[#24243A] text-sm" data-testid="explore-reset-filters">Limpar filtros</button>
        </div>
      )}
      {data && data.pages > 1 && (
        <div className="mt-10 flex justify-center gap-2">
          {Array.from({ length: data.pages }).map((_, i) => (
            <button key={i} onClick={() => set("page", String(i + 1))} data-testid={`explore-page-${i + 1}`}
              className={`h-10 w-10 rounded-xl text-sm border ${page === i + 1 ? "bg-[#D7FF2F] text-[#0B0B10] border-transparent" : "bg-[#11111A] border-[#24243A]"}`}>{i + 1}</button>
          ))}
        </div>
      )}
    </div>
  );
}
