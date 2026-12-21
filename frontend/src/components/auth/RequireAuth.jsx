import { Navigate, useLocation } from "react-router-dom";
import { Show } from "@clerk/react";

export default function RequireAuth({ children }) {
  const loc = useLocation();
  return (
    <>
      <Show when="signed-in">{children}</Show>
      <Show when="signed-out"><Navigate to={`/sign-in?redirect=${encodeURIComponent(loc.pathname + loc.search)}`} replace /></Show>
    </>
  );
}
