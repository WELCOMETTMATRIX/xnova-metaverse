import { useMemo, useState } from "react";
import { X, Minus, Plus, ExternalLink, ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/product-types";
import { formatPrice, useCart } from "@/lib/cart";
import { useUI } from "./state";

export function ProductModal({ product }: { product: Product }) {
  const close = () => useUI.getState().open(null);
  const add = useCart((s) => s.add);
  const firstAvail = product.variants.find((v) => v.available) ?? product.variants[0]!;
  const [sel, setSel] = useState<number[]>(firstAvail.options);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const variant = useMemo(
    () => product.variants.find((v) => product.options.every((_, i) => v.options[i] === sel[i])),
    [product, sel],
  );
  const images = useMemo(() => {
    const own = variant ? product.images.filter((im) => im.variantIds.includes(variant.id)) : [];
    return own.length ? own : product.images;
  }, [product, variant]);
  const [imgIdx, setImgIdx] = useState(0);
  const [zoom, setZoom] = useState(1);
  const img = images[Math.min(imgIdx, images.length - 1)];
  const canBuy = !!variant && variant.available;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-background/70 p-3 backdrop-blur-md" onClick={close}>
      <div className="glass relative grid max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl md:grid-cols-2" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={product.title}>
        <button onClick={close} aria-label="Close" className="absolute right-3 top-3 z-10 rounded-full border border-border bg-card/80 p-2 text-foreground hover:bg-accent"><X className="size-4" /></button>
        <div className="p-4">
          <div className="relative aspect-square overflow-hidden rounded-xl bg-muted" onWheel={(e) => setZoom((z) => Math.max(1, Math.min(3, z - e.deltaY * 0.002)))}>
            {img && <img src={img.src} alt={product.title} className="size-full object-contain transition-transform" style={{ transform: `scale(${zoom})` }} />}
            <span className="absolute bottom-2 left-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Scroll to zoom</span>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {images.map((im, i) => (
              <button key={im.src} onClick={() => { setImgIdx(i); setZoom(1); }} className={`size-16 shrink-0 overflow-hidden rounded-md border ${i === imgIdx ? "border-primary" : "border-border"}`}>
                <img src={im.src} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-4 p-5 md:pl-1">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-primary">MEMEX CORP</p>
          <h2 className="font-display text-2xl font-semibold leading-tight text-foreground">{product.title}</h2>
          <p className="font-display text-3xl text-foreground">{variant ? formatPrice(variant.price) : "Unavailable"}</p>
          {product.options.map((o, oi) => (
            <div key={o.name}>
              <p className="mb-2 font-mono text-xs uppercase tracking-widest text-muted-foreground">{o.name}</p>
              <div className="flex flex-wrap gap-2">
                {o.values.map((v) => (
                  <button key={v.id} onClick={() => { const n = [...sel]; n[oi] = v.id; setSel(n); setImgIdx(0); }}
                    className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${sel[oi] === v.id ? "border-primary bg-primary/15 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>
                    {v.title}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {!canBuy && <p className="text-sm text-destructive">This combination isn't available.</p>}
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-md border border-border">
              <button aria-label="Decrease" className="p-2 text-foreground" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus className="size-4" /></button>
              <span className="w-8 text-center font-mono text-foreground">{qty}</span>
              <button aria-label="Increase" className="p-2 text-foreground" onClick={() => setQty((q) => Math.min(99, q + 1))}><Plus className="size-4" /></button>
            </div>
            <button disabled={!canBuy} onClick={() => {
              if (!variant) return;
              add({ productId: product.id, variantId: variant.id, title: product.title, variantTitle: variant.title, price: variant.price, image: images[0]?.src ?? "", url: product.url, qty });
              setAdded(true);
            }} className="flex flex-1 items-center justify-center gap-2 rounded-md border border-primary/50 bg-primary/10 px-4 py-2.5 text-sm font-medium text-foreground hover:bg-primary/20 disabled:opacity-40">
              <ShoppingBag className="size-4" /> {added ? "Added to cart" : "Add to cart"}
            </button>
          </div>
          <a href={product.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
            Buy now on MEMEX store <ExternalLink className="size-4" />
          </a>
          <p className="text-xs text-muted-foreground">Checkout is completed securely on the official MEMEX CORP store.</p>
          {product.description && <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{product.description}</p>}
        </div>
      </div>
    </div>
  );
}
