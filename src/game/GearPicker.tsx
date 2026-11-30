import { useState } from "react";
import { Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCharacter } from "./character-store";
import { useOutfit } from "./outfit-store";
import { GLASSES, HAT_COLORS, HATS, surprise } from "./accessories";
import { OUTFIT_COLORS } from "@/components/mall/appearance";
import { sfx } from "./sfx";

/** Character screen section: hats and glasses for your own citizen only. */
export default function GearPicker() {
  const character = useCharacter();
  const o = useOutfit();
  const [tab, setTab] = useState<"hats" | "glasses">("hats");
  const roll = () => {
    const s = surprise();
    o.setHat(s.hat); o.setGlasses(s.glasses); o.setHatColor(s.hatColor);
    if (character !== "robot") { const c = () => OUTFIT_COLORS[Math.floor(Math.random() * OUTFIT_COLORS.length)]?.hex ?? null; o.setTop(c()); o.setBottom(c()); }
    sfx.transform();
  };
  const items = tab === "hats" ? HATS : GLASSES;
  const value = tab === "hats" ? o.hat : o.glasses;
  return <div className="space-y-3">
    <p className="text-sm font-semibold">Hats &amp; glasses</p>
    <Button className="w-full" variant="secondary" onClick={roll}><Shuffle className="size-4" /> Surprise me</Button>
    <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">{(["hats", "glasses"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-md py-1.5 text-xs font-medium ${tab === t ? "bg-background text-foreground" : "text-muted-foreground"}`}>{t === "hats" ? "🎩 Hats" : "🕶️ Glasses"}</button>)}</div>
    <div className="grid grid-cols-4 gap-2">{items.map((it) => <button key={it.id} aria-pressed={value === it.id} onClick={() => { if (tab === "hats") o.setHat(it.id as typeof o.hat); else o.setGlasses(it.id as typeof o.glasses); }} className={`grid place-items-center gap-0.5 rounded-lg border p-2 text-[10px] ${value === it.id ? "border-primary bg-primary/10" : "border-border bg-background/40"}`}><span className="text-xl">{it.icon}</span>{it.label}</button>)}</div>
    {tab === "hats" && o.hat !== "none" && o.hat !== "halo" && <div><p className="mb-1.5 text-xs text-muted-foreground">Hat colour</p><div className="flex flex-wrap gap-1.5">{HAT_COLORS.map((c) => <button key={c} aria-label={`Hat colour ${c}`} aria-pressed={o.hatColor === c} onClick={() => o.setHatColor(c)} className={`size-7 rounded-full border-2 ${o.hatColor === c ? "border-primary ring-2 ring-primary/40" : "border-border"}`} style={{ backgroundColor: c }} />)}</div></div>}
    <p className="text-[11px] text-muted-foreground">Only your citizen wears these. Other players see them on you.</p>
  </div>;
}
