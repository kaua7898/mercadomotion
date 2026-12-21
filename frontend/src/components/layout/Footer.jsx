import { Link } from "react-router-dom";
import { Logo } from "./Navbar";

export default function Footer() {
  const cols = [
    { t: "Marketplace", l: [["/explorar", "Todos os templates"], ["/packs", "Packs"], ["/ferramentas", "Plugins & ferramentas"], ["/precos", "Planos"]] },
    { t: "Criar", l: [["/roteiro-ia", "Roteiro com IA"], ["/criador", "Venda seus templates"], ["/biblioteca", "Minha biblioteca"]] },
    { t: "Categorias", l: [["/explorar?category=SaaS%20Promo", "SaaS Promo"], ["/explorar?category=Social%20Reels", "Social Reels"], ["/explorar?category=E-commerce", "E-commerce"], ["/explorar?category=Tipografia%20Cin%C3%A9tica", "Tipografia Cinética"]] },
  ];
  return (
    <footer className="border-t border-[#24243A] bg-[#07070A] mt-24" data-testid="footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid gap-10 md:grid-cols-5">
        <div className="md:col-span-2 space-y-4">
          <Logo />
          <p className="text-sm text-[#A7A9B8] max-w-xs leading-relaxed">O mercado de templates de motion narrativo. Mockups, texto imersivo e roteiros prontos para qualquer vídeo.</p>
          <p className="font-mono text-xs text-[#6B6D80]">Pagamentos seguros • Licença comercial • Preços em R$</p>
        </div>
        {cols.map((c) => (
          <div key={c.t}>
            <h4 className="text-sm font-semibold mb-4">{c.t}</h4>
            <ul className="space-y-2">
              {c.l.map(([to, label]) => (
                <li key={to}><Link to={to} className="text-sm text-[#A7A9B8] hover:text-[#D7FF2F] transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[#24243A] py-6 text-center text-xs text-[#6B6D80]">© {new Date().getFullYear()} mercadomotion.ai — Todos os direitos reservados.</div>
    </footer>
  );
}
