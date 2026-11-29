import { Link } from "@tanstack/react-router";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";

export type ShopArea = "main" | "men" | "women" | "accessories";
const AREAS: { id: ShopArea; label: string }[] = [
  { id: "main", label: "Main area" },
  { id: "men", label: "Men" },
  { id: "women", label: "Women" },
  { id: "accessories", label: "Accessories" },
];

/** The only controls a shop shows: four areas, the way back to the city and the bag. Shared by HoloMall and the Boutique. */
export function ShopNav({ brand, active, onArea, onBag }: { brand: string; active?: ShopArea; onArea: (a: ShopArea) => void; onBag: () => void }) {
  const count = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const item = "whitespace-nowrap px-3 py-1.5 text-[11px] uppercase tracking-[0.24em] transition";
  return (
    <header className="pointer-events-auto fixed inset-x-3 top-3 z-30 flex items-center justify-between gap-2">
      <span className="glass hidden rounded-sm px-4 py-2 font-display text-sm tracking-[0.3em] text-primary md:block">{brand}</span>
      <nav aria-label="Shop areas" className="glass flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-sm px-1 py-1">
        {AREAS.map((a) => (
          <button key={a.id} onClick={() => onArea(a.id)} aria-pressed={active === a.id} className={`${item} ${active === a.id ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}>{a.label}</button>
        ))}
      </nav>
      <div className="flex shrink-0 gap-2">
        <Link to="/" className={`glass flex items-center gap-1.5 rounded-sm ${item} text-foreground hover:text-primary`}>
          <ArrowLeft className="size-3.5 text-primary" /><span className="hidden sm:inline">Back to the city</span><span className="sm:hidden">City</span>
        </Link>
        <button onClick={onBag} className={`glass relative flex items-center gap-1.5 rounded-sm ${item} text-foreground hover:text-primary`} aria-label="Your bag">
          <ShoppingBag className="size-4" /><span className="hidden sm:inline">Your bag</span>
          {count > 0 && <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-primary text-[10px] text-primary-foreground">{count}</span>}
        </button>
      </div>
    </header>
  );
}
