import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HUB, PARKED_CARS } from "./city";
import { SHOP_DOORS } from "./ShopPortals";
import { HELP_TIPS, pickTip } from "./help";

type Spot = { name: string; x: number; z: number };
const SPOTS: Spot[] = [
  ...SHOP_DOORS.map((d) => ({ name: d.id === "mall" ? "HoloMall" : "Boutique", x: d.x, z: d.z + 3 })),
  { name: "Creator Hub", x: HUB.x, z: HUB.z + 8 },
  { name: "Car avenue", x: (PARKED_CARS[0]?.x ?? 34) - 2.5, z: (PARKED_CARS[0]?.z ?? 62) - 6 },
  { name: "Plaza fountain", x: 0, z: 8 },
];

/** What the help robot NOVA says: tips, quick travel and a surprise jump to a random spot. */
export default function HelpPanel({ close, teleport, openPhone }: { close: () => void; teleport: (x: number, z: number) => void; openPhone: () => void }) {
  const [tip, setTip] = useState(() => pickTip(-1));
  return <div className="glass pointer-events-auto absolute left-1/2 top-24 w-[min(92vw,380px)] -translate-x-1/2 rounded-2xl p-4">
    <div className="flex items-start justify-between gap-3"><div><p className="font-display text-sm font-bold text-primary">NOVA · city guide</p><p className="mt-1 text-sm">{HELP_TIPS[tip]}</p></div>
      <Button size="icon" variant="ghost" className="size-7 shrink-0" aria-label="Close guide" onClick={close}><X className="size-4" /></Button></div>
    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Take me to</p>
    <div className="mt-1.5 grid grid-cols-2 gap-1.5">{SPOTS.map((s) => <Button key={s.name} size="sm" variant="secondary" onClick={() => { teleport(s.x, s.z); close(); }}>{s.name}</Button>)}</div>
    <div className="mt-3 grid grid-cols-3 gap-1.5">
      <Button size="sm" variant="outline" onClick={() => setTip((t) => pickTip(t))}>Another tip</Button>
      <Button size="sm" variant="outline" onClick={() => { const s = SPOTS[Math.floor(Math.random() * SPOTS.length)]; if (s) { teleport(s.x, s.z); close(); } }}>🎲 Surprise</Button>
      <Button size="sm" variant="outline" onClick={() => { openPhone(); close(); }}>🎩 Hats</Button>
    </div>
  </div>;
}
