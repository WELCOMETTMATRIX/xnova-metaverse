import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { Grid, OrbitControls, TransformControls } from "@react-three/drei";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import * as THREE from "three";
import { ArrowLeft, Undo2, Redo2, Play, Save, Globe, Lock, Trash2, Copy, RotateCw, MousePointer2, Square } from "lucide-react";
import Atmosphere from "./Atmosphere";
import RoomObjectMesh from "./RoomObjects";
import RoomPlay from "./RoomPlay";
import { CATALOG, catalogFor, isGame, makeObject, newId, type ObjType, type RoomData, type RoomObject, type RoomSettings, type Theme } from "./rooms";
import { TEMPLATES } from "./templates";
import { saveRoom, deleteRoom, type RoomRow } from "./rooms-api";
import { useSession, displayName } from "./session";
import NftSearch from "./NftSearch";
import { safeWebUrl } from "./browser-store";

const snap = (v: number, s = 0.25) => Math.round(v / s) * s;
const ICON: Record<ObjType, string> = { floor: "▭", wall: "▮", glass: "◫", box: "■", pillar: "▯", ramp: "◢", platform: "▬", tree: "🌳", plant: "🪴", lamp: "💡", sofa: "🛋️", screen: "🖥️", statue: "🗿", spawn: "📍", coin: "🪙", goal: "🏁", hazard: "🔥", jumppad: "⤒", checkpoint: "🚩", portal: "🌀", webview: "🌐", nft: "💎" };

type Draft = { title: string; description: string; published: boolean; data: RoomData };

export default function Editor({ room, template: templateId }: { room?: RoomRow; template?: string }) {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { user } = useSession();
  const [draft, setDraft] = useState<Draft>(() => { const template = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[1] ?? TEMPLATES[0]; if (!template) throw new Error("No room templates"); return room ? { title: room.title, description: room.description, published: room.published, data: room.data } : { title: "My new room", description: "", published: false, data: template.make() }; });
  const [picked, setPicked] = useState(!!room || !!TEMPLATES.find((t) => t.id === templateId));
  const [selected, setSelected] = useState<string | null>(null);
  const [tool, setTool] = useState<ObjType | null>(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const past = useRef<RoomData[]>([]), future = useRef<RoomData[]>([]);
  const tc = useRef<{ object?: THREE.Object3D } | null>(null);
  const owner = !room || room.owner_id === user?.id;

  const commit = useCallback((fn: (objs: RoomObject[]) => RoomObject[]) => {
    setDraft((d) => { past.current.push(d.data); if (past.current.length > 80) past.current.shift(); future.current = []; return { ...d, data: { ...d.data, objects: fn(d.data.objects) } }; });
  }, []);
  const setSettings = (s: Partial<RoomSettings>) => setDraft((d) => ({ ...d, data: { ...d.data, settings: { ...d.data.settings, ...s } } }));
  const undo = useCallback(() => setDraft((d) => { const p = past.current.pop(); if (!p) return d; future.current.push(d.data); return { ...d, data: p }; }), []);
  const redo = useCallback(() => setDraft((d) => { const f = future.current.pop(); if (!f) return d; past.current.push(d.data); return { ...d, data: f }; }), []);
  const sel = draft.data.objects.find((o) => o.id === selected) ?? null;
  const update = (patch: Partial<RoomObject>) => sel && commit((objs) => objs.map((o) => (o.id === sel.id ? { ...o, ...patch } : o)));
  const remove = useCallback(() => { if (!selected) return; commit((objs) => objs.filter((o) => o.id !== selected)); setSelected(null); }, [selected, commit]);
  const duplicate = useCallback(() => { const s = draft.data.objects.find((o) => o.id === selected); if (!s) return; const c = { ...s, id: newId(), x: s.x + 1, z: s.z + 1 }; commit((objs) => [...objs, c]); setSelected(c.id); }, [selected, draft, commit]);
  const rotate = useCallback(() => { if (!selected) return; commit((objs) => objs.map((o) => (o.id === selected ? { ...o, rot: (o.rot + 1) % 4 } : o))); }, [selected, commit]);

  useEffect(() => {
    if (testing) return;
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === "Delete" || e.key === "Backspace") remove();
      else if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if (mod && e.key.toLowerCase() === "d") { e.preventDefault(); duplicate(); }
      else if (e.key.toLowerCase() === "r") rotate();
      else if (e.key === "Escape") { setSelected(null); setTool(null); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [testing, remove, undo, redo, duplicate, rotate]);

  const place = (e: ThreeEvent<MouseEvent>, y: number) => {
    if (!tool || e.delta > 4) return false;
    e.stopPropagation();
    const o = makeObject(tool, snap(e.point.x, 0.5), snap(e.point.z, 0.5), snap(y, 0.05));
    if (tool === "coin") o.y += 0.5;
    commit((objs) => [...objs, o]);
    setSelected(o.id);
    return true;
  };

  const save = async (publish?: boolean) => {
    if (!user) { toast("Sign in to save your room", { action: { label: "Sign in", onClick: () => nav({ to: "/auth" }) } }); return; }
    if (draft.data.objects.some((o) => (o.type === "portal" || o.type === "webview") && o.text && !safeWebUrl(o.text))) { toast.error("Use a valid http or https link for webviews and portals."); return; }
    setSaving(true);
    try {
      const published = publish ?? draft.published;
      const id = await saveRoom(user.id, { title: draft.title.trim() || "Untitled", description: draft.description, kind: isGame(draft.data) ? "game" : "room", theme: draft.data.settings.theme, published, data: draft.data, owner_name: displayName(user) }, room && owner ? room.id : undefined);
      setDraft((d) => ({ ...d, published }));
      await qc.invalidateQueries({ queryKey: ["rooms"] });
      toast.success(published ? "Posted! Your room is live in the city." : "Saved");
      if (!room || !owner) nav({ to: "/create/$id", params: { id }, replace: true });
    } catch (err) {
      console.error(err);
      toast.error("Couldn't save. Please try again.");
    } finally { setSaving(false); }
  };
  const destroy = async () => {
    if (!room || !owner || !confirm(`Delete “${draft.title}” forever?`)) return;
    await deleteRoom(room.id);
    await qc.invalidateQueries({ queryKey: ["rooms"] });
    toast.success("Room deleted");
    nav({ to: "/" });
  };

  if (testing) return <RoomPlay data={draft.data} title={`Testing · ${draft.title}`} phone={false} topLeft={<button onClick={() => setTesting(false)} className="pointer-events-auto flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"><Square className="size-4" /> Stop test</button>} />;

  return (
    <div className="fixed inset-0 flex flex-col bg-background">
      <header className="flex items-center gap-2 border-b border-border bg-card px-3 py-2">
        <Link to="/" className="rounded-lg p-2 hover:bg-muted" aria-label="Back to city"><ArrowLeft className="size-4" /></Link>
        <input aria-label="Room name" value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} className="min-w-0 max-w-64 flex-1 rounded-lg bg-transparent px-2 py-1.5 font-display text-base font-semibold outline-hidden focus:bg-muted" />
        <span className="hidden rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground sm:inline">{isGame(draft.data) ? "Minigame" : "Room"} · {draft.data.objects.length} objects</span>
        <div className="ml-auto flex items-center gap-1">
          <button aria-label="Undo" onClick={undo} className="rounded-lg p-2 hover:bg-muted"><Undo2 className="size-4" /></button>
          <button aria-label="Redo" onClick={redo} className="rounded-lg p-2 hover:bg-muted"><Redo2 className="size-4" /></button>
          <button onClick={() => { setSelected(null); setTesting(true); }} className="flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-2 text-sm font-medium hover:bg-muted"><Play className="size-4 text-success" /> Test</button>
          <button disabled={saving} onClick={() => save()} className="flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-2 text-sm font-medium hover:bg-muted"><Save className="size-4" /> Save</button>
          <button disabled={saving} onClick={() => save(!draft.published)} className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">{draft.published ? <><Lock className="size-4" /> Unpost</> : <><Globe className="size-4" /> Post</>}</button>
          {room && owner && <button aria-label="Delete room" onClick={destroy} className="rounded-lg p-2 text-destructive hover:bg-destructive/15"><Trash2 className="size-4" /></button>}
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <aside className="w-32 shrink-0 overflow-y-auto border-r border-border bg-card p-3 md:w-56">
          <button onClick={() => setTool(null)} className={`mb-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm ${!tool ? "bg-primary text-primary-foreground" : "bg-muted"}`}><MousePointer2 className="size-4" /> Select / move</button>
          {(["Build", "Decor", "Game"] as const).map((g) => (
            <div key={g} className="mb-4">
              <p className="mb-1.5 font-mono text-[10px] tracking-[0.2em] text-muted-foreground">{g.toUpperCase()}</p>
              <div className="grid grid-cols-2 gap-1.5">
                {CATALOG.filter((c) => c.group === g).map((c) => (
                  <button key={c.type} onClick={() => setTool(tool === c.type ? null : c.type)} className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[11px] transition ${tool === c.type ? "border-primary bg-primary/15" : "border-border hover:bg-muted"}`}>
                    <span className="text-lg leading-none">{ICON[c.type]}</span>{c.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p className="text-[11px] leading-relaxed text-muted-foreground">Pick an item, click to place. Drag arrows to move. R rotate · Ctrl+D copy · Del remove · Ctrl+Z undo.</p>
        </aside>
        <main className="relative min-w-0 flex-1">
          <Canvas shadows="percentage" dpr={[1, 1.5]} camera={{ position: [18, 16, 22], fov: 45 }} onPointerMissed={() => !tool && setSelected(null)}>
            <Suspense fallback={null}>
              <Atmosphere theme={draft.data.settings.theme} fogFar={260} shadowSize={40} post={false} />
            </Suspense>
            <Grid position-y={0.001} args={[200, 200]} cellSize={1} sectionSize={5} cellColor="#6b7280" sectionColor="#d4a35a" fadeDistance={90} infiniteGrid />
            <mesh rotation-x={-Math.PI / 2} position-y={-0.01} onClick={(e) => place(e, 0)} visible={false}><planeGeometry args={[400, 400]} /><meshBasicMaterial /></mesh>
            {draft.data.objects.map((o) => o.id === selected && !tool ? null : (
              <RoomObjectMesh key={o.id} obj={o} editing />
            ))}
            {draft.data.objects.map((o) => o.id === selected && !tool ? null : (
              <ClickProxy key={`p-${o.id}`} obj={o} onClick={(e) => { if (place(e, e.point.y)) return; if (e.delta > 4) return; e.stopPropagation(); setSelected(o.id); }} />
            ))}
            {sel && !tool && (
              <TransformControls key={sel.id} ref={tc as never} position={[sel.x, sel.y, sel.z]} translationSnap={0.25} onMouseUp={() => { const g = tc.current?.object; if (g) update({ x: snap(g.position.x), y: Math.max(-20, snap(g.position.y)), z: snap(g.position.z) }); }}>
                <RoomObjectMesh obj={{ ...sel, x: 0, y: 0, z: 0 }} editing selected />
              </TransformControls>
            )}
            <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.05} />
          </Canvas>
          {tool && <div className="glass pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full px-4 py-2 text-sm">Placing <b>{catalogFor(tool).label}</b> — click the ground or an object · Esc to stop</div>}
          {!picked && <TemplatePicker onPick={(d) => { setDraft((x) => ({ ...x, data: d })); setPicked(true); }} />}
        </main>
        <aside className="w-40 shrink-0 overflow-y-auto border-l border-border bg-card p-3 text-sm md:w-64">
          {sel ? <Inspector obj={sel} update={update} remove={remove} duplicate={duplicate} rotate={rotate} /> : <RoomSettingsPanel draft={draft} setDraft={setDraft} setSettings={setSettings} />}
          <div className="mt-5 border-t border-border pt-4"><NftSearch onSelect={(n) => { const o = { ...makeObject("nft", 0, 0, 1), model: n.model, text: n.url, nftName: n.name }; commit((objs) => [...objs, o]); setSelected(o.id); setTool(null); }} /></div>
        </aside>
      </div>
    </div>
  );
}

/** Invisible box matching an object's bounds, so clicks land even on thin or hollow shapes. */
function ClickProxy({ obj, onClick }: { obj: RoomObject; onClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const r = obj.rot % 2 === 0;
  const w = r ? obj.w : obj.d, d = r ? obj.d : obj.w, h = Math.max(obj.h, 0.3);
  return <mesh position={[obj.x, obj.y + h / 2 + (obj.type === "coin" ? 0.3 : 0), obj.z]} onClick={onClick}><boxGeometry args={[w, h, d]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>;
}

const Num = ({ label, value, onChange, step = 0.25, min }: { label: string; value: number; onChange: (v: number) => void; step?: number; min?: number }) => (
  <label className="block"><span className="text-[11px] text-muted-foreground">{label}</span>
    <input type="number" step={step} min={min} value={Number(value.toFixed(2))} onChange={(e) => { const v = parseFloat(e.target.value); if (!Number.isNaN(v)) onChange(min !== undefined ? Math.max(min, v) : v); }} className="mt-0.5 w-full rounded-md bg-muted px-2 py-1.5 font-mono text-xs outline-hidden focus:ring-2 focus:ring-ring" /></label>
);

function Inspector({ obj, update, remove, duplicate, rotate }: { obj: RoomObject; update: (p: Partial<RoomObject>) => void; remove: () => void; duplicate: () => void; rotate: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2"><span className="text-2xl">{ICON[obj.type]}</span><h3 className="text-base font-semibold">{catalogFor(obj.type).label}</h3></div>
      <div className="grid grid-cols-3 gap-2"><Num label="X" value={obj.x} onChange={(x) => update({ x })} /><Num label="Y" value={obj.y} onChange={(y) => update({ y })} /><Num label="Z" value={obj.z} onChange={(z) => update({ z })} /></div>
      <div className="grid grid-cols-3 gap-2"><Num label="Width" value={obj.w} min={0.1} onChange={(w) => update({ w })} /><Num label="Height" value={obj.h} min={0.05} onChange={(h) => update({ h })} /><Num label="Depth" value={obj.d} min={0.1} onChange={(d) => update({ d })} /></div>
      <label className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">Color</span><input type="color" value={obj.color} onChange={(e) => update({ color: e.target.value })} className="h-8 w-16 cursor-pointer rounded bg-transparent" /></label>
      {obj.type === "screen" && <label className="block"><span className="text-[11px] text-muted-foreground">Screen text</span><input value={obj.text ?? ""} onChange={(e) => update({ text: e.target.value })} className="mt-0.5 w-full rounded-md bg-muted px-2 py-1.5 text-xs" /></label>}
      {obj.type === "portal" && <label className="block"><span className="text-[11px] text-muted-foreground">Opens web page (URL)</span><input value={obj.text ?? ""} placeholder="https://…" onChange={(e) => update({ text: e.target.value })} className="mt-0.5 w-full rounded-md bg-muted px-2 py-1.5 text-xs" /></label>}
      {(obj.type === "webview" || obj.type === "nft") && <><label className="block text-[11px] text-muted-foreground">Name<input aria-label="Display name" value={obj.nftName ?? ""} onChange={(e) => update({ nftName: e.target.value })} className="mt-1 w-full rounded-md bg-muted p-2 text-xs text-foreground" /></label><label className="block text-[11px] text-muted-foreground">Website / OpenSea URL<input aria-label="Webview URL" value={obj.text ?? ""} onChange={(e) => update({ text: e.target.value })} className="mt-1 w-full rounded-md bg-muted p-2 text-xs text-foreground" /></label></>}
      {obj.type === "platform" && <Num label="Moves side to side (metres, 0 = still)" value={obj.move ?? 0} min={0} step={0.5} onChange={(move) => update({ move })} />}
      {obj.type === "nft" && <label className="block text-[11px] text-muted-foreground">3D model URL (.glb / .gltf)<input aria-label="3D model URL" value={obj.model ?? ""} onChange={(e) => update({ model: e.target.value })} className="mt-1 w-full rounded-md bg-muted p-2 text-xs text-foreground" /></label>}
      <div className="grid grid-cols-3 gap-2">
        <button onClick={rotate} className="flex flex-col items-center gap-1 rounded-lg bg-muted py-2 text-[11px]"><RotateCw className="size-4" />Rotate</button>
        <button onClick={duplicate} className="flex flex-col items-center gap-1 rounded-lg bg-muted py-2 text-[11px]"><Copy className="size-4" />Copy</button>
        <button onClick={remove} className="flex flex-col items-center gap-1 rounded-lg bg-destructive/20 py-2 text-[11px] text-destructive"><Trash2 className="size-4" />Delete</button>
      </div>
    </div>
  );
}

function RoomSettingsPanel({ draft, setDraft, setSettings }: { draft: Draft; setDraft: React.Dispatch<React.SetStateAction<Draft>>; setSettings: (s: Partial<RoomSettings>) => void }) {
  const s = draft.data.settings;
  const themes: Theme[] = ["dusk", "noon", "night", "studio"];
  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold">Room settings</h3>
      <label className="block"><span className="text-[11px] text-muted-foreground">Description</span><textarea value={draft.description} onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} rows={3} className="mt-0.5 w-full resize-none rounded-md bg-muted px-2 py-1.5 text-xs" /></label>
      <div><span className="text-[11px] text-muted-foreground">Lighting</span>
        <div className="mt-1 grid grid-cols-2 gap-1.5">{themes.map((t) => <button key={t} onClick={() => setSettings({ theme: t })} className={`rounded-md py-1.5 text-xs capitalize ${s.theme === t ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{t}</button>)}</div>
      </div>
      <div className="rounded-lg border border-border p-3">
        <p className="mb-2 text-xs font-semibold">Minigame rules</p>
        <Num label="Time limit in seconds (0 = none)" value={s.timeLimit} min={0} step={5} onChange={(timeLimit) => setSettings({ timeLimit })} />
        <label className="mt-3 flex items-center justify-between text-xs">Collect all coins to finish<input type="checkbox" checked={s.requireAllCoins} onChange={(e) => setSettings({ requireAllCoins: e.target.checked })} className="size-4 accent-[var(--primary)]" /></label>
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Add a Goal, Coins, Hazards or Jump pads and your room becomes a playable minigame.</p>
      </div>
      <p className="text-[11px] text-muted-foreground">{draft.published ? "Posted — visible to everyone in the city." : "Private draft — only you can see it."}</p>
    </div>
  );
}

function TemplatePicker({ onPick }: { onPick: (d: RoomData) => void }) {
  const items = useMemo(() => TEMPLATES, []);
  return (
    <div className="absolute inset-0 z-10 grid place-items-center bg-background/70 p-6 backdrop-blur-md">
      <div className="w-full max-w-2xl">
        <h2 className="text-center text-3xl font-bold">Start creating</h2>
        <p className="mt-1 text-center text-sm text-muted-foreground">Pick a starting point. You can change everything.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {items.map((t) => (
            <button key={t.id} onClick={() => onPick(t.make())} className="glass rounded-2xl p-5 text-left transition hover:-translate-y-0.5 hover:border-primary">
              <p className="font-display text-lg font-semibold">{t.name}</p><p className="text-sm text-muted-foreground">{t.desc}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
