import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Show, UserButton } from "@clerk/react";
import { motion } from "framer-motion";
import { Menu, Search, ShoppingBag, Sparkles, Zap } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { useApp } from "@/context/AppContext";

const LINKS = [
  { to: "/explorar", label: "Explorar" },
  { to: "/packs", label: "Packs" },
  { to: "/ferramentas", label: "Ferramentas" },
  { to: "/roteiro-ia", label: "Roteiro IA" },
  { to: "/precos", label: "Preços" },
];

export function Logo() {
  return (
    <Link to="/" data-testid="nav-logo-link" className="flex items-center gap-2 shrink-0">
      <span className="grid place-items-center h-8 w-8 rounded-lg bg-[#D7FF2F]">
        <Zap size={18} className="text-[#0B0B10]" fill="#0B0B10" />
      </span>
      <span className="font-display font-bold text-lg tracking-tight">mercadomotion<span className="text-[#D7FF2F]">.ai</span></span>
    </Link>
  );
}

export default function Navbar() {
  const { cart, me } = useApp();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const search = (e) => {
    e.preventDefault();
    navigate(`/explorar${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  };

  const roleLinks = [
    { to: "/biblioteca", label: "Biblioteca", show: !!me },
    { to: "/criador", label: "Criador", show: !!me },
    { to: "/admin", label: "Admin", show: me?.role === "admin" },
  ].filter((l) => l.show);

  const linkCls = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isActive ? "text-[#D7FF2F]" : "text-[#A7A9B8] hover:text-white"}`;

  return (
    <motion.header data-testid="navbar" className={`sticky top-0 z-50 border-b transition-colors ${scrolled ? "bg-[#07070A]/90 backdrop-blur-xl border-[#24243A]" : "bg-[#07070A] border-transparent"}`}>
      <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-4 transition-[height] ${scrolled ? "h-14" : "h-16"}`}>
        <Logo />
        <nav className="hidden lg:flex items-center gap-1 ml-4">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkCls} data-testid={`nav-${l.to.slice(1)}-link`}>
              {l.label === "Roteiro IA" ? <span className="inline-flex items-center gap-1"><Sparkles size={14} /> {l.label}</span> : l.label}
            </NavLink>
          ))}
        </nav>
        <form onSubmit={search} className="hidden xl:flex flex-1 min-w-[180px] max-w-sm ml-auto relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A7A9B8]" />
          <input data-testid="global-search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar templates, packs, scripts..."
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#11111A] border border-[#24243A] text-sm placeholder:text-[#6B6D80] focus:outline-none focus:ring-2 focus:ring-[#D7FF2F]/60" />
        </form>
        <div className="flex items-center gap-2 ml-auto xl:ml-0">
          {roleLinks.map((l) => (
            <NavLink key={l.to} to={l.to} className={(a) => `hidden lg:inline-flex ${linkCls(a)}`} data-testid={`nav-${l.to.slice(1)}-link`}>{l.label}</NavLink>
          ))}
          <Link to="/carrinho" data-testid="nav-cart-button" className="relative grid place-items-center h-10 w-10 rounded-xl bg-[#11111A] border border-[#24243A] hover:border-[#D7FF2F]/60 transition-colors">
            <ShoppingBag size={18} />
            {cart.length > 0 && (
              <motion.span key={cart.length} initial={{ scale: 0 }} animate={{ scale: 1 }} data-testid="nav-cart-count"
                className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-[#FF5A1F] text-[11px] font-bold grid place-items-center text-white">
                {cart.length}
              </motion.span>
            )}
          </Link>
          <Show when="signed-out">
            <Link to="/sign-in" data-testid="nav-sign-in-button" className="hidden sm:inline-flex h-10 items-center px-4 rounded-xl text-sm font-medium border border-[#24243A] hover:bg-white/5">Entrar</Link>
            <Link to="/precos" data-testid="nav-subscribe-button" className="btn-lift hidden sm:inline-flex h-10 items-center px-4 rounded-xl text-sm font-semibold bg-[#D7FF2F] text-[#0B0B10] glow-lime">Assinar</Link>
          </Show>
          <Show when="signed-in">
            {me && !me.subscription?.active && (
              <Link to="/precos" data-testid="nav-subscribe-button" className="btn-lift hidden sm:inline-flex h-10 items-center px-4 rounded-xl text-sm font-semibold bg-[#D7FF2F] text-[#0B0B10]">Assinar</Link>
            )}
            <div data-testid="nav-user-button" className="grid place-items-center h-10 w-10"><UserButton /></div>
          </Show>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button data-testid="nav-mobile-menu-button" className="lg:hidden grid place-items-center h-10 w-10 rounded-xl bg-[#11111A] border border-[#24243A]"><Menu size={18} /></button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-[#0B0B10] border-[#24243A] w-[300px]">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <form onSubmit={(e) => { search(e); setOpen(false); }} className="relative mt-8 mb-4">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A7A9B8]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar..." data-testid="mobile-search-input"
                  className="w-full h-11 pl-9 pr-3 rounded-xl bg-[#11111A] border border-[#24243A] text-sm" />
              </form>
              <div className="flex flex-col gap-1">
                {[...LINKS, ...roleLinks].map((l) => (
                  <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)} className={linkCls} data-testid={`mobile-nav-${l.to.slice(1)}-link`}>{l.label}</NavLink>
                ))}
                <Show when="signed-out">
                  <Link to="/sign-in" onClick={() => setOpen(false)} className="mt-4 h-11 grid place-items-center rounded-xl bg-[#D7FF2F] text-[#0B0B10] font-semibold" data-testid="mobile-sign-in-button">Entrar</Link>
                </Show>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </motion.header>
  );
}
