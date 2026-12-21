import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/react";
import { toast } from "sonner";
import { useAuthedHttp } from "@/lib/api";

const Ctx = createContext(null);

export function AppProvider({ children }) {
  const { isSignedIn, isLoaded } = useAuth();
  const authed = useAuthedHttp();
  const [me, setMe] = useState(null);
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem("mm_cart") || "[]"); } catch { return []; }
  });

  useEffect(() => { localStorage.setItem("mm_cart", JSON.stringify(cart)); }, [cart]);

  const refreshMe = useCallback(async () => {
    if (!isSignedIn) { setMe(null); return; }
    try { const { data } = await authed("get", "/me"); setMe(data); } catch { setMe(null); }
  }, [isSignedIn, authed]);

  useEffect(() => { if (isLoaded) refreshMe(); }, [isLoaded, isSignedIn, refreshMe]);

  const addToCart = useCallback((p) => {
    setCart((c) => {
      if (c.find((x) => x.id === p.id)) { toast("Este item já está no carrinho"); return c; }
      toast.success(`${p.title} adicionado ao carrinho`);
      return [...c, { id: p.id, slug: p.slug, title: p.title, price_cents: p.price_cents, type: p.type, category: p.category, preview: p.preview }];
    });
  }, []);
  const removeFromCart = useCallback((id) => setCart((c) => c.filter((x) => x.id !== id)), []);
  const clearCart = useCallback(() => setCart([]), []);

  const value = useMemo(() => ({ me, refreshMe, cart, addToCart, removeFromCart, clearCart, isSignedIn }),
    [me, refreshMe, cart, addToCart, removeFromCart, clearCart, isSignedIn]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
