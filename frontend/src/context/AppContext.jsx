import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/react";
import { useAuthedHttp } from "@/lib/api";

const Ctx = createContext(null);

export function AppProvider({ children }) {
  const { isSignedIn, isLoaded } = useAuth();
  const authed = useAuthedHttp();
  const [me, setMe] = useState(null);

  const refreshMe = useCallback(async () => {
    if (!isSignedIn) { setMe(null); return; }
    try { const { data } = await authed("get", "/me"); setMe(data); } catch { setMe(null); }
  }, [isSignedIn, authed]);

  useEffect(() => { if (isLoaded) refreshMe(); }, [isLoaded, isSignedIn, refreshMe]);

  const plan = me?.subscription?.active ? me.subscription.plan : null;
  const value = useMemo(() => ({ me, refreshMe, isSignedIn, isLoaded, plan }), [me, refreshMe, isSignedIn, isLoaded, plan]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
