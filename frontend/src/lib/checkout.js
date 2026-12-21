import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { toast } from "sonner";
import { errMsg, useAuthedHttp } from "@/lib/api";
import { useApp } from "@/context/AppContext";

/* Shared checkout actions: subscribe, buy one video, upgrade Mensal -> Premium. */
export function useCheckout() {
  const authed = useAuthedHttp();
  const { isSignedIn } = useAuth();
  const { refreshMe } = useApp();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(null);
  const origin = window.location.origin;

  const needLogin = useCallback((next) => {
    if (isSignedIn) return false;
    navigate(`/sign-in?redirect=${encodeURIComponent(next || window.location.pathname)}`);
    return true;
  }, [isSignedIn, navigate]);

  const subscribe = useCallback(async (lookup_key, next) => {
    if (needLogin(next)) return;
    setBusy(lookup_key);
    try {
      const { data } = await authed("post", "/payments/checkout", { lookup_key, origin_url: origin, next: next || "/estudio" });
      window.location.href = data.checkout_url;
    } catch (e) { toast.error(errMsg(e)); setBusy(null); }
  }, [authed, needLogin, origin]);

  const buyItem = useCallback(async (product_id) => {
    setBusy("item");
    try {
      const { data } = await authed("post", "/payments/checkout-item", { product_id, origin_url: origin });
      window.location.href = data.checkout_url;
    } catch (e) { toast.error(errMsg(e)); setBusy(null); }
  }, [authed, origin]);

  const upgrade = useCallback(async () => {
    setBusy("upgrade");
    try {
      const { data } = await authed("post", "/payments/upgrade", { origin_url: origin });
      await refreshMe();
      toast.success(`Bem-vindo ao Premium!${data.charged_cents ? ` Cobrado: R$ ${(data.charged_cents / 100).toFixed(2).replace(".", ",")} (diferença proporcional).` : ""}`);
      return true;
    } catch (e) { toast.error(errMsg(e)); return false; } finally { setBusy(null); }
  }, [authed, origin, refreshMe]);

  const portal = useCallback(async () => {
    setBusy("portal");
    try {
      const { data } = await authed("post", "/payments/portal", { origin_url: origin });
      window.location.href = data.url;
    } catch (e) { toast.error(errMsg(e)); setBusy(null); }
  }, [authed, origin]);

  return { busy, subscribe, buyItem, upgrade, portal };
}
