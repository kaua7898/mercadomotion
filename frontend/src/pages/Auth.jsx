import { SignIn, SignUp } from "@clerk/react";
import { useSearchParams } from "react-router-dom";
import { Zap } from "lucide-react";
import MotionPreview from "@/components/motion/MotionPreview";

const PV = { variant: "saas", mockup: "dashboard", palette: { bg: "#0B0B10", surface: "#151524", accent: "#D7FF2F", accent2: "#2EE9C6", text: "#F5F6FA" },
  scenes: [{ kind: "hook", label: "Bem-vindo", title: "Seu próximo vídeo começa aqui", text: "" }, { kind: "solution", label: "Motion", title: "Edite e baixe em 15 segundos", text: "" }, { kind: "cta", label: "CTA", title: "Entre e crie", text: "mercadomotion.ai" }] };

function Shell({ children }) {
  return (
    <div className="relative min-h-[calc(100vh-64px)] grid lg:grid-cols-2 noise">
      <div className="hidden lg:flex flex-col justify-center p-12 border-r border-[#24243A] bg-[#0B0B10]">
        <div className="inline-flex items-center gap-2 mb-6"><Zap className="text-[#D7FF2F]" /> <span className="font-display font-bold">mercadomotion.ai</span></div>
        <MotionPreview preview={PV} />
        <p className="text-[#A7A9B8] mt-6 max-w-md">Entre para editar no Mercado Estúdio, salvar seus vídeos e usar o Mercado Prompt.</p>
      </div>
      <div className="flex items-center justify-center p-4 py-12">{children}</div>
    </div>
  );
}

function useRedirect() {
  const [p] = useSearchParams();
  const r = p.get("redirect") || "";
  return r.startsWith("/") && !r.startsWith("//") ? r : "/estudio";
}

export function SignInPage() {
  const to = useRedirect();
  return <Shell><div data-testid="sign-in-page"><SignIn routing="path" path="/sign-in" signUpUrl={`/sign-up?redirect=${encodeURIComponent(to)}`} withSignUp fallbackRedirectUrl={to} signUpFallbackRedirectUrl={to} /></div></Shell>;
}

export function SignUpPage() {
  const to = useRedirect();
  return <Shell><div data-testid="sign-up-page"><SignUp routing="path" path="/sign-up" signInUrl={`/sign-in?redirect=${encodeURIComponent(to)}`} fallbackRedirectUrl={to} signInFallbackRedirectUrl={to} /></div></Shell>;
}
