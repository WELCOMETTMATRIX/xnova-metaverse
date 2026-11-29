import { X, Minus, Plus, ExternalLink, Trash2 } from "lucide-react";
import type { Product } from "@/lib/product-types";
import { cartSubtotal, formatPrice, useCart } from "@/lib/cart";

/** Shared bag drawer: real store products, each item links to its live checkout page. */
export function Bag({ products, onClose }: { products: Product[]; onClose: () => void }) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex justify-end bg-background/50" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="glass flex h-full w-full max-w-md flex-col">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-display text-lg tracking-[0.2em] text-foreground">YOUR BAG</h2>
          <button onClick={onClose} aria-label="Close bag" className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5"><Cart products={products} /></div>
      </aside>
    </div>
  );
}

function Cart({ products }: { products: Product[] }) {
  const { items, setQty, remove } = useCart();
  const ids = new Set(products.map((p) => p.id));
  if (!items.length) return <p className="text-sm text-muted-foreground">Your cart is empty. Walk up to a product and press E.</p>;
  return (
    <div className="flex flex-col gap-4">
      {items.map((i) => {
        const gone = products.length > 0 && !ids.has(i.productId);
        return (
          <div key={i.key} className="grid grid-cols-[64px_minmax(0,1fr)] gap-3">
            <img src={i.image} alt="" className="size-16 rounded-md bg-muted object-cover" />
            <div className="min-w-0">
              <p className="truncate text-sm text-foreground">{i.title}</p>
              <p className="text-xs text-muted-foreground">{i.variantTitle} · {formatPrice(i.price)}</p>
              {gone && <p className="text-xs text-destructive">No longer available</p>}
              <div className="mt-2 flex items-center gap-2">
                <button aria-label="Decrease" onClick={() => setQty(i.key, i.qty - 1)} className="rounded border border-border p-1 text-foreground"><Minus className="size-3" /></button>
                <span className="w-6 text-center font-mono text-sm text-foreground">{i.qty}</span>
                <button aria-label="Increase" onClick={() => setQty(i.key, i.qty + 1)} className="rounded border border-border p-1 text-foreground"><Plus className="size-3" /></button>
                <a href={i.url} target="_blank" rel="noopener noreferrer" className="ml-auto text-xs text-primary hover:underline">Checkout item</a>
                <button aria-label="Remove" onClick={() => remove(i.key)} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>
              </div>
            </div>
          </div>
        );
      })}
      <div className="border-t border-border pt-4">
        <div className="flex justify-between text-foreground"><span>Subtotal</span><span className="font-mono">{formatPrice(cartSubtotal(items))}</span></div>
        <p className="mt-1 text-xs text-muted-foreground">Shipping and taxes are calculated at checkout. The MEMEX store checks out one product page at a time — use "Checkout item" for each, or open the store.</p>
        <a href="https://memexcorp.printify.me/" target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">Open MEMEX store <ExternalLink className="size-4" /></a>
      </div>
    </div>
  );
}

