import axios from "axios";
import { useCallback } from "react";
import { useAuth } from "@clerk/react";

export const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
export const http = axios.create({ baseURL: API });

export function useAuthedHttp() {
  const { getToken } = useAuth();
  return useCallback(
    async (method, url, data, extra = {}) => {
      const token = await getToken();
      return http.request({ method, url, data, ...extra, headers: { ...(extra.headers || {}), Authorization: `Bearer ${token}` } });
    },
    [getToken]
  );
}

export const brl = (cents) =>
  ((cents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const errMsg = (e) => {
  const d = e?.response?.data?.detail;
  if (Array.isArray(d)) return d.map((x) => x.msg).join(", ");
  return d || e?.message || "Algo deu errado";
};

export const TYPE_LABEL = { template: "Template", pack: "Pack", plugin: "Plugin/Script", tool: "Ferramenta" };

export async function downloadBlob(authed, product) {
  const res = await authed("get", `/products/${product.id}/download`, undefined, { responseType: "blob" });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${product.slug}-mercadomotion.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function blobErr(e) {
  if (e?.response?.data instanceof Blob) {
    try { return JSON.parse(await e.response.data.text()).detail || "Falha no download"; } catch { return "Falha no download"; }
  }
  return errMsg(e);
}
