import { useEffect, useRef, useState } from "react";
import { Move } from "lucide-react";
import { useBoutique, type RoomId } from "@/lib/boutique-store";
import type { Product } from "@/lib/boutique-types";
import type { Product as StoreProduct } from "@/lib/product-types";
import { useUI } from "@/components/mall/state";
import { ProductModal } from "@/components/mall/ProductModal";
import { ShopNav, type ShopArea } from "@/components/shop/ShopNav";
import { Bag } from "@/components/shop/Bag";
import { camBus, input } from "./world";

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 ? 2 : 0 });
const glass = "border border-primary/25 bg-background/70 backdrop-blur-xl";
const goldBtn = "rounded-sm bg-primary px-5 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-primary-foreground transition hover:brightness-110 disabled:opacity-40";
const AREA_ROOM: Record<ShopArea, RoomId> = { main: "atrium", men: "men", women: "women", accessories: "accessories" };

export function Hud({ products, store, error }: { products: Product[]; store: StoreProduct[]; error?: string }) {
  const entered = useBoutique((s) => s.entered);
  const room = useBoutique((s) => s.room);
  const hovered = useBoutique((s) => s.hovered);
  const openId = useUI((s) => s.openProduct);
  const [bag, setBag] = useState(false);
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(window.matchMedia("(pointer: coarse)").matches), []);
  const hoveredP = products.find((p) => p.id === hovered);
  const open = store.find((p) => p.id === openId);
  const active = (Object.keys(AREA_ROOM) as ShopArea[]).find((a) => AREA_ROOM[a] === room);

  return (
    <div className="pointer-events-none absolute inset-0 font-sans text-foreground">
      <ShopNav brand="BOUTIQUE" {...(entered && active ? { active } : {})} onArea={(a) => { if (!entered) camBus.enter(); else camBus.flyTo(AREA_ROOM[a]); }} onBag={() => setBag(true)} />
      {error && <div className={`absolute left-1/2 top-20 -translate-x-1/2 px-4 py-2 text-sm text-destructive ${glass}`}>{error}</div>}
      {!entered && <Intro />}
      {entered && !open && hoveredP && !touch && (
        <div className={`absolute bottom-16 left-1/2 -translate-x-1/2 px-3 py-1.5 text-xs ${glass}`}>{hoveredP.name} · <span className="text-primary">{money(hoveredP.price)}</span> — click to inspect</div>
      )}
      {entered && !open && touch && <Joystick />}
      {open && <div className="pointer-events-auto"><ProductModal product={open} /></div>}
      {bag && <Bag products={store} onClose={() => setBag(false)} />}
    </div>
  );
}

function Intro() {
  return (
    <div className="pointer-events-auto absolute inset-0 grid place-items-center bg-gradient-to-t from-background via-background/40 to-transparent">
      <div className="mt-40 px-6 text-center">
        <p className="text-[10px] uppercase tracking-[0.6em] text-primary">The flagship</p>
        <h1 className="mt-4 font-display text-4xl tracking-[0.25em] md:text-6xl">ANOMALYXIS</h1>
        <p className="mx-auto mt-4 max-w-md text-sm text-muted-foreground">Walk the marble atrium as your own citizen. Every piece on the floor is a real product from the store.</p>
        <button onClick={() => camBus.enter()} className={`${goldBtn} mt-8`}>Enter the boutique</button>
      </div>
    </div>
  );
}

function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const R = 48;
  const update = (e: React.PointerEvent) => {
    const r = base.current?.getBoundingClientRect();
    if (!r) return;
    let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    const l = Math.hypot(x, y);
    if (l > R) { x = (x / l) * R; y = (y / l) * R; }
    setKnob({ x, y });
    input.right = x / R;
    input.forward = -y / R;
  };
  const end = () => { id.current = null; setKnob({ x: 0, y: 0 }); input.right = 0; input.forward = 0; };
  useEffect(() => end, []);
  return (
    <div
      ref={base}
      className="pointer-events-auto absolute bottom-8 left-8 grid h-28 w-28 touch-none place-items-center rounded-full border border-primary/40 bg-background/40 backdrop-blur"
      onPointerDown={(e) => { id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); update(e); }}
      onPointerMove={(e) => { if (e.pointerId === id.current) update(e); }}
      onPointerUp={end}
      onPointerCancel={end}
      aria-label="Move"
    >
      <div className="grid h-12 w-12 place-items-center rounded-full bg-primary/80 text-primary-foreground" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}>
        <Move className="h-4 w-4" />
      </div>
    </div>
  );
}
