import { Navigate } from "react-router-dom";
import { Show } from "@clerk/react";

export default function RequireAuth({ children }) {
  return (
    <>
      <Show when="signed-in">{children}</Show>
      <Show when="signed-out"><Navigate to="/sign-in" replace /></Show>
    </>
  );
}
