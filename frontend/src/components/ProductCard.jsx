import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, Plus, Star } from "lucide-react";
import MotionPreview from "@/components/motion/MotionPreview";
import { useApp } from "@/context/AppContext";
import { brl, TYPE_LABEL } from "@/lib/api";

export default function ProductCard({ product, index = 0 }) {
  const [hover, setHover] = useState(false);
  const { addToCart } = useApp();
  const aspect = product.type === "template" && product.aspects?.[0] === "9:16" ? "16:9" : "16:9";
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay: (index % 4) * 0.06, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}
      data-testid={`product-card-${product.slug}`}
      className="group rounded-2xl bg-[#11111A] border border-[#24243A] overflow-hidden hover:border-[#D7FF2F]/50 transition-colors">
      <Link to={`/template/${product.slug}`} className="block relative" data-testid={`product-card-link-${product.slug}`}>
        <MotionPreview preview={product.preview} aspect={aspect} playing={hover} compact rounded={false} testId={`product-card-preview-${product.slug}`} />
        <div className="absolute top-3 left-3 flex gap-1.5">
          <span className="px-2 py-1 rounded-md text-[10px] font-mono uppercase tracking-wider bg-[#07070A]/90 border border-white/10">{TYPE_LABEL[product.type]}</span>
          {product.featured && <span className="px-2 py-1 rounded-md text-[10px] font-mono uppercase tracking-wider bg-[#FF5A1F] text-white">Em alta</span>}
        </div>
        {product.aspects?.length > 0 && (
          <div className="absolute top-3 right-3 px-2 py-1 rounded-md text-[10px] font-mono bg-[#07070A]/90 border border-white/10">{product.aspects.join(" · ")}</div>
        )}
        <div className={`absolute inset-0 flex items-end justify-end p-3 transition-opacity ${hover ? "opacity-100" : "opacity-0"}`}>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D7FF2F] text-[#0B0B10] text-xs font-semibold">
            <Eye size={14} /> Prévia ao vivo
          </span>
        </div>
      </Link>
      <div className="p-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/template/${product.slug}`}><h3 className="font-semibold truncate group-hover:text-[#D7FF2F] transition-colors">{product.title}</h3></Link>
          <div className="mt-1 flex items-center gap-2 text-xs text-[#A7A9B8]">
            <span className="truncate">{product.category}</span>
            <span className="inline-flex items-center gap-0.5 shrink-0"><Star size={11} className="text-[#FFD23F]" fill="#FFD23F" /> {product.rating}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-display font-bold text-sm" data-testid={`product-card-price-${product.slug}`}>{brl(product.price_cents)}</span>
          <button onClick={() => addToCart(product)} data-testid={`product-card-add-to-cart-${product.slug}`} aria-label="Adicionar ao carrinho"
            className="btn-lift grid place-items-center h-8 w-8 rounded-lg bg-[#151524] border border-[#24243A] hover:bg-[#D7FF2F] hover:text-[#0B0B10]">
            <Plus size={16} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export function CardSkeleton() {
  return (
    <div className="rounded-2xl bg-[#11111A] border border-[#24243A] overflow-hidden animate-pulse">
      <div className="aspect-video bg-[#151524]" />
      <div className="p-4 space-y-2"><div className="h-4 w-2/3 bg-[#151524] rounded" /><div className="h-3 w-1/3 bg-[#151524] rounded" /></div>
    </div>
  );
}
