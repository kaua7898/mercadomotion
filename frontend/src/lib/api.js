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

export const TYPE_LABEL = { template: "Template", text: "Motion de texto", data: "Números & gráficos", mockup: "Mockup" };
export const TYPE_ROUTES = [
  { type: "template", to: "/templates", label: "Templates narrativos" },
  { type: "text", to: "/motion-de-texto", label: "Motion de texto" },
  { type: "data", to: "/numeros-e-graficos", label: "Números & gráficos" },
  { type: "mockup", to: "/mockups", label: "Mockups" },
];
export const PLAN_NAME = { mm_mensal: "Plano Mensal", mm_premium: "Plano Premium", admin: "Admin" };

export function saveFile(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
