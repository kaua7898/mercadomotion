import "@/App.css";
import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import ClerkAuthProvider from "@/components/auth/ClerkAuthProvider";
import RequireAuth from "@/components/auth/RequireAuth";
import { AppProvider } from "@/context/AppContext";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Home from "@/pages/Home";
import Explore from "@/pages/Explore";
import ProductPage from "@/pages/ProductPage";
import Pricing from "@/pages/Pricing";
import Studio from "@/pages/Studio";
import MyVideos from "@/pages/MyVideos";
import MercadoPrompt from "@/pages/MercadoPrompt";
import Creator from "@/pages/Creator";
import Admin from "@/pages/Admin";
import { PaymentCancel, PaymentSuccess } from "@/pages/Payment";
import { SignInPage, SignUpPage } from "@/pages/Auth";

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function Chrome({ children }) {
  const { pathname } = useLocation();
  const studio = /^\/estudio\/.+/.test(pathname);
  return (<>{children}{!studio && <Footer />}</>);
}

function App() {
  useEffect(() => { document.documentElement.classList.add("dark"); document.title = "mercadomotion.ai — Vídeos de 15s prontos para editar"; }, []);
  return (
    <div className="App">
      <BrowserRouter>
        <ClerkAuthProvider>
          <AppProvider>
            <ScrollTop />
            <Navbar />
            <Chrome>
              <main>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/explorar" element={<Explore />} />
                  <Route path="/templates" element={<Explore presetType="template" title="Templates narrativos" eyebrow="Histórias em 15s" />} />
                  <Route path="/motion-de-texto" element={<Explore presetType="text" title="Motion de texto" eyebrow="Tipografia cinética & legendas" />} />
                  <Route path="/numeros-e-graficos" element={<Explore presetType="data" title="Números e gráficos" eyebrow="Contadores, KPIs e charts" />} />
                  <Route path="/mockups" element={<Explore presetType="mockup" title="Mockups com a sua marca" eyebrow="Celular, notebook, tablet, monitor e outdoor" />} />
                  <Route path="/template/:slug" element={<ProductPage />} />
                  <Route path="/precos" element={<Pricing />} />
                  <Route path="/mercado-prompt" element={<MercadoPrompt />} />
                  <Route path="/estudio" element={<RequireAuth><MyVideos /></RequireAuth>} />
                  <Route path="/estudio/:slug" element={<RequireAuth><Studio /></RequireAuth>} />
                  <Route path="/criador" element={<RequireAuth><Creator /></RequireAuth>} />
                  <Route path="/admin" element={<RequireAuth><Admin /></RequireAuth>} />
                  <Route path="/payment/success" element={<PaymentSuccess />} />
                  <Route path="/payment/cancel" element={<PaymentCancel />} />
                  <Route path="/sign-in/*" element={<SignInPage />} />
                  <Route path="/sign-up/*" element={<SignUpPage />} />
                  <Route path="/roteiro-ia" element={<Navigate to="/mercado-prompt" replace />} />
                  <Route path="/biblioteca" element={<Navigate to="/estudio" replace />} />
                  <Route path="/meus-videos" element={<Navigate to="/estudio" replace />} />
                  <Route path="/planos" element={<Navigate to="/precos" replace />} />
                  <Route path="/carrinho" element={<Navigate to="/explorar" replace />} />
                  <Route path="/packs" element={<Navigate to="/explorar" replace />} />
                  <Route path="/ferramentas" element={<Navigate to="/explorar" replace />} />
                  <Route path="*" element={<div className="max-w-7xl mx-auto px-4 py-24"><h1 className="text-4xl font-bold">Página não encontrada</h1></div>} />
                </Routes>
              </main>
            </Chrome>
            <Toaster theme="dark" position="bottom-right" richColors />
          </AppProvider>
        </ClerkAuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
