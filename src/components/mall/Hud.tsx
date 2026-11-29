import { useEffect, useMemo, useRef, useState } from "react";
import { ShoppingBag, Search, Map as MapIcon, Settings, Maximize, X, Minus, Plus, ExternalLink, Trash2, Shirt } from "lucide-react";
import type { Product } from "@/lib/product-types";
import { cartSubtotal, formatPrice, useCart } from "@/lib/cart";
import { input, player, useUI } from "./state";
import { ATRIUM_R, productSlots, STORE } from "./layout";
import { StylePanel } from "./StylePanel";

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  const close = () => useUI.getState().setPanel(null);
  return (
    <div className="glass fixed bottom-3 right-3 top-20 z-30 flex w-[min(420px,calc(100vw-1.5rem))] flex-col rounded-2xl">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h2 className="font-display text-lg text-foreground">{title}</h2>
        <button onClick={close} aria-label="Close panel" className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
      </div>
      <div className="flex-1 overflow-y-auto p-5">{children}</div>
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

function Catalog({ products }: { products: Product[] }) {
  const [q, setQ] = useState("");
  const list = products.filter((p) => p.title.toLowerCase().includes(q.toLowerCase()));
  const slots = useMemo(() => productSlots(products.length), [products.length]);
  return (
    <div>
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search products"
        className="mb-4 w-full rounded-md border border-border bg-input/30 px-3 py-2 text-sm text-foreground outline-hidden focus:border-primary" />
      <div className="grid grid-cols-2 gap-3">
        {list.map((p) => (
          <div key={p.id} className="overflow-hidden rounded-lg border border-border bg-card/50">
            <button onClick={() => useUI.getState().open(p.id)} className="block w-full text-left">
              {p.images[0] && <img src={p.images[0].src} alt={p.title} loading="lazy" className="aspect-square w-full object-cover" />}
              <p className="line-clamp-2 px-2 pt-2 text-xs text-foreground">{p.title}</p>
              <p className="px-2 font-mono text-xs text-primary">{formatPrice(p.minPrice)}</p>
            </button>
            <button onClick={() => {
              const s = slots[products.indexOf(p)];
              if (s) {
                player.x = s.x + Math.sin(s.rotY) * 2.8;
                player.z = s.z + Math.cos(s.rotY) * 2.8;
                player.camYaw = s.rotY;
                player.yaw = s.rotY + Math.PI;
                useUI.getState().setPanel(null);
              }
            }} className="w-full px-2 pb-2 pt-1 text-left font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground">Teleport →</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniMap({ count, big }: { count: number; big?: boolean }) {
  const dot = useRef<HTMLDivElement>(null);
  const slots = useMemo(() => productSlots(count), [count]);
  const S = big ? 3 : 1.5; // px per meter
  const W = 110 * S, H = 150 * S, ox = W / 2, oz = 50 * S;
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (dot.current) dot.current.style.transform = `translate(${ox + player.x * S - 4}px, ${oz + player.z * S - 4}px)`;
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [S, ox, oz]);
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-background/60" style={{ width: W, height: H * 0.85 }}>
      <div className="absolute rounded-full border border-primary/40" style={{ left: ox - ATRIUM_R * S, top: oz - ATRIUM_R * S + 50 * S * 0, width: ATRIUM_R * 2 * S, height: ATRIUM_R * 2 * S, transform: `translateY(${0}px)` }} />
      <div className="absolute border border-primary/70 bg-primary/5" style={{ left: ox + STORE.minX * S, top: oz + STORE.minZ * S, width: (STORE.maxX - STORE.minX) * S, height: (STORE.maxZ - STORE.minZ) * S }} />
      {slots.map((s, i) => <div key={i} className="absolute size-1 rounded-full bg-muted-foreground" style={{ left: ox + s.x * S, top: oz + s.z * S }} />)}
      <div ref={dot} className="absolute size-2 rounded-full bg-primary" />
      {big && <span className="absolute font-mono text-[10px] text-primary" style={{ left: ox - 30, top: oz + STORE.minZ * S + 6 }}>MEMEX CORP</span>}
    </div>
  );
}

function Joystick() {
  const [knob, setKnob] = useState<{ x: number; y: number } | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  return (
    <div className="fixed bottom-6 left-6 z-20 size-32 touch-none rounded-full border border-border bg-background/30 md:hidden"
      onPointerDown={(e) => { origin.current = { x: e.clientX, y: e.clientY }; setKnob({ x: 0, y: 0 }); (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => {
        if (!knob) return;
        let dx = e.clientX - origin.current.x, dy = e.clientY - origin.current.y;
        const d = Math.hypot(dx, dy); if (d > 48) { dx *= 48 / d; dy *= 48 / d; }
        setKnob({ x: dx, y: dy }); input.joyX = dx / 48; input.joyY = -dy / 48; input.sprint = d > 44;
      }}
      onPointerUp={() => { setKnob(null); input.joyX = 0; input.joyY = 0; input.sprint = false; }}>
      <div className="absolute left-1/2 top-1/2 size-12 rounded-full bg-primary/40" style={{ transform: `translate(calc(-50% + ${knob?.x ?? 0}px), calc(-50% + ${knob?.y ?? 0}px))` }} />
    </div>
  );
}

export function Hud({ products, error }: { products: Product[]; error?: string }) {
  const { panel, setPanel, nearest, shadows, toggleShadows } = useUI();
  const count = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const near = products.find((p) => p.id === nearest);
  const btn = "rounded-sm border border-border bg-background/70 p-2.5 text-foreground backdrop-blur-xl transition hover:border-primary/70 hover:text-primary";
  const jump = (x: number, z: number) => { player.x = x; player.z = z; player.camYaw = 0; player.yaw = Math.PI; setPanel(null); };
  return (
    <>
      <header className="fixed left-3 right-3 top-3 z-20 flex items-center justify-between gap-2">
        <div className="glass flex items-center gap-3 rounded-sm px-4 py-2">
          <span className="font-display text-sm font-medium tracking-[0.3em] text-primary">HOLOMALL</span>
          <span className="hidden text-[10px] uppercase tracking-[0.35em] text-muted-foreground sm:inline">× MEMEX CORP</span>
        </div>
        <div className="glass hidden items-center gap-1 rounded-sm px-1.5 py-1 lg:flex">
          <button onClick={() => jump(0, 18)} className="px-3 py-1 text-[11px] uppercase tracking-[0.24em] text-muted-foreground transition hover:text-primary">Atrium</button>
          <button onClick={() => jump(0, -27)} className="px-3 py-1 text-[11px] uppercase tracking-[0.24em] text-muted-foreground transition hover:text-primary">Flagship Gallery</button>
        </div>
        <nav className="flex gap-2">
          <button className={`${btn} flex items-center gap-1.5 px-3 ${panel === "style" ? "border-primary text-primary" : ""}`} aria-label="Style character" onClick={() => setPanel(panel === "style" ? null : "style")}>
            <Shirt className="size-4" />
            <span className="hidden text-[11px] uppercase tracking-[0.2em] sm:inline">Style</span>
          </button>
          <button className={btn} aria-label="Search catalog" onClick={() => setPanel(panel === "catalog" ? null : "catalog")}><Search className="size-4" /></button>
          <button className={btn} aria-label="Map" onClick={() => setPanel(panel === "map" ? null : "map")}><MapIcon className="size-4" /></button>
          <button className={`${btn} relative`} aria-label="Cart" onClick={() => setPanel(panel === "cart" ? null : "cart")}>
            <ShoppingBag className="size-4" />
            {count > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-primary px-1.5 font-mono text-[10px] text-primary-foreground">{count}</span>}
          </button>
          <button className={btn} aria-label="Settings" onClick={() => setPanel(panel === "settings" ? null : "settings")}><Settings className="size-4" /></button>
          <button className={`${btn} hidden sm:block`} aria-label="Fullscreen" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen(); }}><Maximize className="size-4" /></button>
        </nav>
      </header>

      <div className="fixed bottom-3 left-3 z-10 hidden md:block"><MiniMap count={products.length} /></div>
      <p className="fixed bottom-3 left-1/2 z-10 hidden -translate-x-1/2 text-[10px] uppercase tracking-[0.26em] text-muted-foreground md:block">WASD move · Drag look · Shift sprint · Space jump · Click or E inspect</p>

      {error && <div className="glass fixed left-1/2 top-20 z-20 -translate-x-1/2 rounded-lg px-4 py-2 text-sm text-destructive">{error}</div>}

      {near && (
        <div className="fixed bottom-24 left-1/2 z-20 -translate-x-1/2 text-center">
          <button onClick={() => useUI.getState().open(near.id)} className="glass flex items-center gap-3 rounded-full py-2 pl-2 pr-5">
            <span className="flex size-8 items-center justify-center rounded-full border border-primary font-mono text-sm text-primary">E</span>
            <span className="max-w-[60vw] truncate text-sm text-foreground">{near.title}</span>
            <span className="font-mono text-sm text-primary">{formatPrice(near.minPrice)}</span>
          </button>
        </div>
      )}

      <Joystick />
      <button className="fixed bottom-10 right-6 z-20 size-16 rounded-full border border-primary bg-primary/20 font-mono text-foreground md:hidden" onClick={() => { input.jump = true; }}>JUMP</button>

      {panel === "cart" && <Panel title="Cart"><Cart products={products} /></Panel>}
      {panel === "catalog" && <Panel title={`Catalog · ${products.length}`}><Catalog products={products} /></Panel>}
      {panel === "style" && <Panel title="Character Style"><StylePanel /></Panel>}
      {panel === "map" && <Panel title="World map"><MiniMap count={products.length} big /></Panel>}
      {panel === "settings" && (
        <Panel title="Settings">
          <label className="flex items-center justify-between text-sm text-foreground">Shadows (graphics quality)
            <input type="checkbox" checked={shadows} onChange={toggleShadows} className="size-4 accent-[var(--primary)]" />
          </label>
          <p className="mt-6 text-xs text-muted-foreground">Press Esc to open or close settings.</p>
        </Panel>
      )}
    </>
  );
}
