import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import Avatar from "./Avatar";
import CharacterSwitcher from "./CharacterSwitcher";
import GearPicker from "./GearPicker";
import { useCharacter } from "./character-store";
import { useOutfit } from "./outfit-store";
import { OUTFIT_COLORS } from "@/components/mall/appearance";
import { createPlayer } from "./sim";
import { DEFAULT_LOOK, validUsername, type RobotStyle } from "./citizen";
import { useCitizen, photoUrl } from "./profile-api";
import { useSession, displayName } from "./session";

export default function CitizenEditor() {
  const { user } = useSession();
  const profile = useCitizen();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const character = useCharacter();
  const [style, setStyle] = useState<RobotStyle>("classic");
  const [color, setColor] = useState(DEFAULT_LOOK.robot_color);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const player = useMemo(() => createPlayer(), []);
  const image = useQuery({ queryKey: ["photo", profile.data?.avatar_url], queryFn: () => photoUrl(profile.data?.avatar_url ?? ""), enabled: !!profile.data?.avatar_url, staleTime: 3000000 });
  useEffect(() => { if (!profile.data) { setName(displayName(user)); return; } setName(profile.data.display_name); setStyle(profile.data.robot_style); setColor(profile.data.robot_color); }, [profile.data, user]);
  const save = async () => {
    if (!user || !validUsername(name)) return;
    setBusy(true);
    try {
      const { error } = await supabase.from("profiles").upsert({ id: user.id, display_name: name.trim(), robot_style: style, robot_color: color }, { onConflict: "id" }).select("id").single();
      if (error) throw error;
      const auth = await supabase.auth.updateUser({ data: { full_name: name.trim() } });
      if (auth.error) throw auth.error;
      await qc.invalidateQueries({ queryKey: ["citizen"] });
      await qc.invalidateQueries({ queryKey: ["people"] });
      toast.success("Citizen updated");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save citizen"); } finally { setBusy(false); }
  };
  return <div className="space-y-3"><h3 className="text-lg font-semibold">Your citizen</h3>{profile.isError && <p className="text-xs text-destructive">Your citizen couldn't load.</p>}
    <div className="relative h-44 overflow-hidden rounded-lg bg-background/60">
      <Canvas camera={{ position: [0, 1.1, 3.4], fov: 40 }}><ambientLight intensity={2} /><directionalLight position={[3, 4, 4]} intensity={3} /><Suspense fallback={null}><group position={[0, -0.8, 0]}><Avatar character={character} player={player} npc outfit tint={color} style={style} /></group></Suspense></Canvas>
    </div>
    <div className="flex justify-center"><label className="relative grid size-14 cursor-pointer place-items-center overflow-hidden rounded-full bg-secondary">{image.data ? <img src={image.data} alt="Profile" className="size-full object-cover" /> : <Camera className="size-5" />}<input aria-label="Profile photo" type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" disabled={!user || uploading} onChange={async (e) => {
      const f = e.target.files?.[0]; if (!f || !user) return;
      if (f.size > 5 * 1024 * 1024) { toast.error("Choose a photo under 5 MB"); return; }
      setUploading(true);
      const path = `${user.id}/${crypto.randomUUID()}.${f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg"}`;
      try { const r = await supabase.storage.from("citizen-photos").upload(path, f); if (r.error) throw r.error; const u = await supabase.from("profiles").update({ avatar_url: path }).eq("id", user.id); if (u.error) throw u.error; await qc.invalidateQueries({ queryKey: ["citizen"] }); toast.success("Profile photo updated"); } catch (err) { toast.error(err instanceof Error ? err.message : "Photo upload failed"); } finally { setUploading(false); }
    }} /></label></div>
    <label className="block text-xs text-muted-foreground">Username<input aria-label="Username" className="mt-1 w-full rounded-md bg-muted px-3 py-2 text-sm text-foreground" value={name} minLength={2} maxLength={32} onChange={(e) => setName(e.target.value)} /></label>
    <CharacterSwitcher className="mx-auto w-fit" />
    {character !== "robot" ? <OutfitPicker /> : <>
    <div className="grid grid-cols-2 gap-2">{(["classic", "nova", "scout", "luxe"] as const).map((s) => <Button key={s} size="sm" variant={style === s ? "default" : "secondary"} onClick={() => setStyle(s)}>{s === "nova" ? "Nova · feminine" : s.charAt(0).toUpperCase() + s.slice(1)}</Button>)}</div>
    <label className="flex items-center justify-between text-xs text-muted-foreground">Robot color<input aria-label="Robot color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-14 cursor-pointer rounded bg-transparent" /></label></>}
    <GearPicker />
    <Button className="w-full" disabled={!user || busy || !validUsername(name)} onClick={save}><Save className="size-4" />{busy ? "Saving…" : "Save citizen"}</Button>
  </div>;
}

function Swatches({ label, value, onChange }: { label: string; value: string | null; onChange: (hex: string | null) => void }) {
  return <div><p className="mb-1.5 text-xs text-muted-foreground">{label} · <span className="text-foreground">{value ? (OUTFIT_COLORS.find((c) => c.hex === value)?.name ?? value) : "Original"}</span></p>
    <div className="flex flex-wrap items-center gap-1.5">
      <button type="button" onClick={() => onChange(null)} aria-pressed={value === null} className={`rounded-full border px-2 py-1 text-[10px] ${value === null ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>Original</button>
      {OUTFIT_COLORS.map((c) => <button key={c.hex} type="button" title={c.name} aria-label={`${label} ${c.name}`} aria-pressed={value === c.hex} onClick={() => onChange(c.hex)} className={`size-6 rounded-full border-2 ${value === c.hex ? "border-primary ring-2 ring-primary/40" : "border-border"}`} style={{ backgroundColor: c.hex }} />)}
    </div></div>;
}

/** Clothes colours for the boy and girl citizens; saved on this device and worn everywhere (city, shops, museum). */
function OutfitPicker() {
  const { top, bottom, setTop, setBottom } = useOutfit();
  return <div className="space-y-3 rounded-lg bg-background/40 p-3"><p className="text-sm font-medium">Clothes</p><Swatches label="Top" value={top} onChange={setTop} /><Swatches label="Bottom" value={bottom} onChange={setBottom} /></div>;
}
