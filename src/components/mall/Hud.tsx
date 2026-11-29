import { useMemo, useRef, useState } from "react";
import type { Product } from "@/lib/product-types";
import { formatPrice } from "@/lib/cart";
import { classify } from "@/lib/boutique-types";
import { ShopNav, type ShopArea } from "@/components/shop/ShopNav";
import { Bag } from "@/components/shop/Bag";
import { input, player, useUI } from "./state";
import { productSlots } from "./layout";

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
  const nearest = useUI((s) => s.nearest);
  const [bag, setBag] = useState(false);
  const [area, setArea] = useState<ShopArea>("main");
  const near = products.find((p) => p.id === nearest);
  const slots = useMemo(() => productSlots(products.length), [products.length]);
  const go = (a: ShopArea) => {
    setArea(a);
    if (a === "main") { player.x = 0; player.z = 18; player.camYaw = 0; player.yaw = Math.PI; return; }
    const i = products.findIndex((p) => classify(p.title, p.tags).collection === a);
    const s = slots[i >= 0 ? i : 0];
    if (!s) { player.x = 0; player.z = -27; return; }
    player.x = s.x + Math.sin(s.rotY) * 2.8;
    player.z = s.z + Math.cos(s.rotY) * 2.8;
    player.camYaw = s.rotY;
    player.yaw = s.rotY + Math.PI;
  };
  return (
    <>
      <ShopNav brand="HOLOMALL" active={area} onArea={go} onBag={() => setBag(true)} />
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
      {bag && <Bag products={products} onClose={() => setBag(false)} />}
    </>
  );
}
