import { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Shuffle } from "lucide-react";
import * as THREE from "three";
import { Button } from "@/components/ui/button";
import Avatar from "./Avatar";
import { useCharacter } from "./character-store";
import { useOutfit } from "./outfit-store";
import { createPlayer } from "./sim";
import { GLASSES, HAT_COLORS, HATS, surprise } from "./accessories";
import { OUTFIT_COLORS } from "@/components/mall/appearance";
import { useCitizen } from "./profile-api";
import { normalizeLook } from "./citizen";
import { sfx } from "./sfx";

function Turntable({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.6; });
  return <group ref={g}>{children}</group>;
}

/** Phone app: try on hats and glasses. Worn everywhere and seen by other players. */
export default function GearApp() {
  const character = useCharacter();
  const o = useOutfit();
  const look = normalizeLook(useCitizen().data);
  const [tab, setTab] = useState<"hats" | "glasses">("hats");
  const player = useMemo(() => createPlayer(), []);
  const roll = () => {
    const s = surprise();
    o.setHat(s.hat); o.setGlasses(s.glasses); o.setHatColor(s.hatColor);
    if (character !== "robot") { const c = () => OUTFIT_COLORS[Math.floor(Math.random() * OUTFIT_COLORS.length)]?.hex ?? null; o.setTop(c()); o.setBottom(c()); }
    player.emote = "victory"; setTimeout(() => { player.emote = undefined; }, 1600);
    sfx.transform();
  };
  const items = tab === "hats" ? HATS : GLASSES;
  const value = tab === "hats" ? o.hat : o.glasses;
  return <div className="space-y-3">
    <h3 className="text-lg font-semibold">Hats &amp; glasses</h3>
    <div className="relative h-48 overflow-hidden rounded-xl bg-[radial-gradient(circle_at_50%_30%,oklch(0.35_0.06_260),oklch(0.14_0.02_260))]">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0.1, 2.8], fov: 34 }}><ambientLight intensity={1.4} /><directionalLight position={[2, 4, 3]} intensity={3} /><pointLight position={[-2, 2, -2]} intensity={8} color="#7fb6ff" />
        <Suspense fallback={null}><group position={[0, -0.6, 0]}><Turntable><Avatar character={character} player={player} npc outfit tint={look.robot_color} style={look.robot_style} clothes={{ top: o.top, bottom: o.bottom, hat: o.hat, glasses: o.glasses, hatColor: o.hatColor }} /></Turntable></group></Suspense></Canvas>
    </div>
    <Button className="w-full" variant="secondary" onClick={roll}><Shuffle className="size-4" /> Surprise me</Button>
    <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">{(["hats", "glasses"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-md py-1.5 text-xs font-medium ${tab === t ? "bg-background text-foreground" : "text-muted-foreground"}`}>{t === "hats" ? "🎩 Hats" : "🕶️ Glasses"}</button>)}</div>
    <div className="grid grid-cols-4 gap-2">{items.map((it) => <button key={it.id} aria-pressed={value === it.id} onClick={() => { if (tab === "hats") o.setHat(it.id as typeof o.hat); else o.setGlasses(it.id as typeof o.glasses); }} className={`grid place-items-center gap-0.5 rounded-lg border p-2 text-[10px] ${value === it.id ? "border-primary bg-primary/10" : "border-border bg-background/40"}`}><span className="text-xl">{it.icon}</span>{it.label}</button>)}</div>
    {tab === "hats" && o.hat !== "none" && o.hat !== "halo" && <div><p className="mb-1.5 text-xs text-muted-foreground">Hat colour</p><div className="flex flex-wrap gap-1.5">{HAT_COLORS.map((c) => <button key={c} aria-label={`Hat colour ${c}`} aria-pressed={o.hatColor === c} onClick={() => o.setHatColor(c)} className={`size-7 rounded-full border-2 ${o.hatColor === c ? "border-primary ring-2 ring-primary/40" : "border-border"}`} style={{ backgroundColor: c }} />)}</div></div>}
    <p className="text-[11px] text-muted-foreground">Saved on this device. Other players see what you wear.</p>
  </div>;
}
