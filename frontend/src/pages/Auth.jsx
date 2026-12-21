import { SignIn, SignUp } from "@clerk/react";
import { Zap } from "lucide-react";
import MotionPreview from "@/components/motion/MotionPreview";

const PV = { variant: "saas", mockup: "dashboard", palette: { bg: "#0B0B10", surface: "#151524", accent: "#D7FF2F", accent2: "#2EE9C6", text: "#F5F6FA" },
  scenes: [{ kind: "hook", label: "Bem-vindo", title: "Seu próximo vídeo começa aqui", text: "" }, { kind: "solution", label: "Motion", title: "Templates que contam histórias", text: "" }, { kind: "cta", label: "CTA", title: "Entre e crie", text: "mercadomotion.ai" }] };

function Shell({ children }) {
  return (
    <div className="relative min-h-[calc(100vh-64px)] grid lg:grid-cols-2 noise">
      <div className="hidden lg:flex flex-col justify-center p-12 border-r border-[#24243A] bg-[#0B0B10]">
        <div className="inline-flex items-center gap-2 mb-6"><Zap className="text-[#D7FF2F]" /> <span className="font-display font-bold">mercadomotion.ai</span></div>
        <MotionPreview preview={PV} />
        <p className="text-[#A7A9B8] mt-6 max-w-md">Templates de motion narrativo, packs, plugins e roteiro com IA — tudo em um só lugar.</p>
      </div>
      <div className="flex items-center justify-center p-4 py-12">{children}</div>
    </div>
  );
}

export function SignInPage() {
  return <Shell><div data-testid="sign-in-page"><SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp /></div></Shell>;
}

export function SignUpPage() {
  return <Shell><div data-testid="sign-up-page"><SignUp routing="path" path="/sign-up" signInUrl="/sign-in" /></div></Shell>;
}
