import "@/App.css";
import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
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
import Cart from "@/pages/Cart";
import AIScript from "@/pages/AIScript";
import Library from "@/pages/Library";
import Creator from "@/pages/Creator";
import Admin from "@/pages/Admin";
import { PaymentCancel, PaymentSuccess } from "@/pages/Payment";
import { SignInPage, SignUpPage } from "@/pages/Auth";

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function App() {
  useEffect(() => { document.documentElement.classList.add("dark"); document.title = "mercadomotion.ai — Templates de Motion Narrativo"; }, []);
  return (
    <div className="App">
      <BrowserRouter>
        <ClerkAuthProvider>
          <AppProvider>
            <ScrollTop />
            <Navbar />
            <main>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/explorar" element={<Explore />} />
                <Route path="/packs" element={<Explore presetType="pack" title="Packs de Motion" eyebrow="Economize com packs" />} />
                <Route path="/ferramentas" element={<Explore presetType="plugin,tool" title="Plugins, scripts e ferramentas premium" eyebrow="Ferramentas" />} />
                <Route path="/template/:slug" element={<ProductPage />} />
                <Route path="/precos" element={<Pricing />} />
                <Route path="/carrinho" element={<Cart />} />
                <Route path="/roteiro-ia" element={<AIScript />} />
                <Route path="/biblioteca" element={<RequireAuth><Library /></RequireAuth>} />
                <Route path="/criador" element={<RequireAuth><Creator /></RequireAuth>} />
                <Route path="/admin" element={<RequireAuth><Admin /></RequireAuth>} />
                <Route path="/payment/success" element={<PaymentSuccess />} />
                <Route path="/payment/cancel" element={<PaymentCancel />} />
                <Route path="/sign-in/*" element={<SignInPage />} />
                <Route path="/sign-up/*" element={<SignUpPage />} />
                <Route path="*" element={<div className="max-w-7xl mx-auto px-4 py-24 text-center"><h1 className="text-4xl font-bold">Página não encontrada</h1></div>} />
              </Routes>
            </main>
            <Footer />
            <Toaster theme="dark" position="bottom-right" richColors />
          </AppProvider>
        </ClerkAuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
