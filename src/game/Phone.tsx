import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Home as HomeIcon, X, Battery, Signal, Wifi, Play, Pencil, Trash2, Eye, EyeOff, Plus, LogOut, Gamepad2, DoorOpen } from "lucide-react";
import { APPS, ABOUT, appUrl, type XApp } from "./apps";
import AppHostSwitch from "./AppHostSwitch";
import { useAppHost } from "./app-host";
import { toast } from "sonner";
import Messages from "./Messages";
import { browser } from "./browser-store";
import { input } from "./input";
import { useSession, displayName } from "./session";
import { listMine, listPublished, deleteRoom, setPublished, type RoomRow } from "./rooms-api";
import { DISTRICTS } from "./city";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { phone, usePhone, usePhoneDestination } from "./phone-store";
import CitizenEditor from "./CitizenEditor";
import Community from "./Community";
import PhoneApp from "./PhoneApp";
import { MEMEXCORP } from "./memexcorp";
import { PartnerLogos } from "@/components/brand/PartnerLogos";
import { useCitizen } from "./profile-api";
import { useViewPreferences, viewPreferences } from "./view-preferences";

type Screen = "home" | "links" | "rooms" | "studio" | "map" | "messages" | "about" | "profile" | "settings" | "community" | "robot" | "memexcorp" | "phone" | "games" | "shops";

const CORE: { id: Screen; label: string; icon: string; hue: number }[] = [
  { id: "phone", label: "Phone", icon: "📞", hue: 140 },
  { id: "messages", label: "Messages", icon: "💬", hue: 150 },
  { id: "community", label: "Community", icon: "🏙️", hue: 150 },
  { id: "robot", label: "Character", icon: "🧑", hue: 35 },
  { id: "games", label: "Games", icon: "🎮", hue: 20 },
  { id: "shops", label: "Shops", icon: "🛍️", hue: 50 },
  { id: "rooms", label: "Worlds", icon: "🌐", hue: 210 },
  { id: "studio", label: "Studio", icon: "🛠️", hue: 35 },
  { id: "map", label: "Map", icon: "🗺️", hue: 140 },
  { id: "links", label: "XNOVA Apps", icon: "📱", hue: 280 },
  { id: "about", label: "About us", icon: "ℹ️", hue: 330 },
  { id: "profile", label: "Profile", icon: "👤", hue: 190 },
  { id: "settings", label: "Settings", icon: "⚙️", hue: 230 },
];

const iconBg = (h: number) => ({ "--app-hue": h } as React.CSSProperties);

function Clock() {
  const [t, setT] = useState("");
  useEffect(() => { const f = () => setT(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })); f(); const i = setInterval(f, 15000); return () => clearInterval(i); }, []);
  return <span>{t}</span>;
}

export default function Phone({ onTeleport, playerPos }: { onTeleport?: (x: number, z: number) => void; playerPos?: () => { x: number; z: number } }) {
  const open = usePhone();
  const destination = usePhoneDestination();
  const setOpen = (value: boolean | ((v: boolean) => boolean)) => phone.show(typeof value === "function" ? value(open) : value);
  const [screen, setScreen] = useState<Screen>("home");
  const [, force] = useState(0);
  const nav = useNavigate();
  // Opening an app puts the phone away; the player reopens it with P or the button.
  const launch = (url: string, name: string) => { browser.openTab(url, name); setOpen(false); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (e.code === "KeyP" || e.code === "ArrowUp" && e.altKey) phone.toggle();
      if (e.code === "Escape") phone.show(false);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  useEffect(() => { if (!open) setScreen("home"); else if (destination) setScreen(destination); }, [open, destination]);
  useEffect(() => { if (screen !== "map" || !open) return; const i = setInterval(() => force((n) => n + 1), 250); return () => clearInterval(i); }, [screen, open]);

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen((o) => !o)} aria-label="Phone" className="glass pointer-events-auto absolute bottom-5 right-5 z-30 flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-xl">
        <span className="text-lg">📱</span> Phone <kbd className="rounded bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">P</kbd>
      </Button>
      {open && <div onPointerDown={(e) => e.stopPropagation()} className="pointer-events-auto absolute bottom-4 right-4 z-50 sm:right-10">
        <div className="phone-shell relative h-[620px] max-h-[calc(100dvh-2rem)] w-[300px] max-w-[calc(100vw-2rem)] rounded-[2.6rem] border-[3px] p-2.5">
          <div className="absolute left-1/2 top-3.5 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-background" />
          <div className="phone-wallpaper relative flex h-full flex-col overflow-hidden rounded-[2rem]">
            <div className="flex items-center justify-between px-6 pb-1 pt-3 text-[11px] font-semibold"><Clock /><span className="flex items-center gap-1"><Signal className="size-3" /><Wifi className="size-3" /><Battery className="size-4" /></span></div>
            <div className="flex items-center justify-between px-3 pt-3"><Button variant="ghost" size="icon" className="size-7" aria-label="Back to phone home" disabled={screen === "home"} onClick={() => setScreen("home")}><ChevronLeft className="size-4" /></Button><span className="text-[10px] font-semibold">XNOVA PHONE</span><Button variant="ghost" size="icon" className="size-7" aria-label="Close phone" onClick={() => setOpen(false)}><X className="size-4" /></Button></div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-3">
              {screen !== "home" && (
                <button onClick={() => setScreen("home")} className="mb-3 flex items-center gap-1 text-sm text-primary"><ChevronLeft className="size-4" /> Home</button>
              )}
              {screen === "home" && <Home go={setScreen} launch={launch} />}
              {screen === "links" && <Links go={setScreen} launch={launch} />}
              {screen === "memexcorp" && <Memexcorp launch={launch} />}
              {screen === "community" && <Community onSignIn={() => { setOpen(false); nav({ to: "/auth" }); }} />}
              {screen === "robot" && <CitizenEditor />}
              {screen === "phone" && <PhoneApp onSignIn={() => { setOpen(false); nav({ to: "/auth" }); }} />}
              {screen === "messages" && <Messages close={() => setOpen(false)} onSignIn={() => { setOpen(false); nav({ to: "/auth" }); }} />}
              {screen === "games" && <GamesApp close={() => setOpen(false)} launch={launch} />}
              {screen === "shops" && <ShopsApp close={() => setOpen(false)} />}
              {screen === "rooms" && <RoomsApp close={() => setOpen(false)} />}
              {screen === "studio" && <Studio close={() => setOpen(false)} />}
              {screen === "map" && <MapApp onTeleport={onTeleport} pos={playerPos?.()} />}
              {screen === "about" && <About />}
              {screen === "profile" && <Profile close={() => setOpen(false)} />}
              {screen === "settings" && <Settings />}
            </div>
            <Button variant="ghost" onClick={() => setScreen("home")} aria-label="Home button" className="mx-auto mb-2 h-9 w-16 rounded-full"><HomeIcon className="size-5" /></Button>
          </div>
        </div>
      </div>}
    </>
  );
}

function AppIcon({ icon, label, hue, onClick }: { icon: string; label: string; hue: number; onClick: () => void }) {
  return (
    <Button variant="ghost" onClick={onClick} aria-label={label} className="group h-auto w-full min-w-0 flex-col gap-1.5 p-0 hover:bg-transparent">
      <span className="app-icon grid size-12 place-items-center rounded-xl text-2xl shadow-lg ring-1 ring-border transition group-hover:scale-105 group-active:scale-95" style={iconBg(hue)}>{icon}</span>
      <span className="min-h-7 w-full min-w-0 whitespace-normal break-words px-0.5 text-center text-[10px] font-medium leading-tight tracking-tight text-foreground">{label}</span>
    </Button>
  );
}

function useOpenApp(launch: (u: string, n: string) => void, go: (s: Screen) => void) {
  const host = useAppHost((s) => s.host);
  return (app: XApp) => {
    // The Lovable Memexcorp icon opens its built-in directory; Vercel opens Comicverse.
    if (app.name === "Memexcorp" && host === "lovable") { go("memexcorp"); return; }
    const url = appUrl(app, host);
    if (!url) {
      toast.error(`${app.name} is not deployed on ${host === "vercel" ? "Vercel" : "Lovable"} yet.`);
      return;
    }
    launch(url, app.name);
  };
}

function Home({ go, launch }: { go: (s: Screen) => void; launch: (u: string, n: string) => void }) {
  const { user } = useSession();
  const citizen = useCitizen();
  const [page, setPage] = useState(0);
  const [touch, setTouch] = useState(0);
  const openApp = useOpenApp(launch, go);
  const entries = [...CORE.map((a) => ({ ...a, action: () => go(a.id) })), ...APPS.map((a) => ({ id: a.name, label: a.name, icon: a.icon, hue: a.hue, action: () => openApp(a) }))];
  const pages = Math.ceil(entries.length / 12);
  return (
    <div>
      <p className="font-display text-4xl font-semibold"><Clock /></p>
      <p className="mb-3 text-xs text-muted-foreground">{citizen.data?.display_name ?? displayName(user)}</p>
      <div className="mb-3"><AppHostSwitch /></div>
      <div className="grid min-h-[300px] grid-cols-4 gap-x-2 gap-y-4" onTouchStart={(e) => setTouch(e.touches[0]?.clientX ?? 0)} onTouchEnd={(e) => { const d = (e.changedTouches[0]?.clientX ?? touch) - touch; if (Math.abs(d) > 40) setPage((p) => Math.max(0, Math.min(pages - 1, p + (d < 0 ? 1 : -1)))); }}>
        {entries.slice(page * 12, page * 12 + 12).map((a) => <AppIcon key={a.id} icon={a.icon} label={a.label} hue={a.hue} onClick={a.action} />)}
      </div>
      <div className="mt-3 flex items-center justify-center gap-2"><Button variant="ghost" size="icon" aria-label="Previous apps" disabled={page === 0} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="size-4" /></Button>{Array.from({ length: pages }, (_, i) => <Button key={i} variant="ghost" size="icon" className="size-6" aria-label={`App page ${i + 1}`} aria-pressed={page === i} onClick={() => setPage(i)}><span className={`size-1.5 rounded-full ${page === i ? "bg-primary" : "bg-muted-foreground/50"}`} /></Button>)}<Button variant="ghost" size="icon" aria-label="Next apps" disabled={page === pages - 1} onClick={() => setPage((p) => p + 1)}><ChevronRight className="size-4" /></Button></div>
    </div>
  );
}

function Links({ launch, go }: { launch: (u: string, n: string) => void; go: (s: Screen) => void }) {
  const host = useAppHost((s) => s.host);
  const openApp = useOpenApp(launch, go);
  return (
    <div>
      <h3 className="mb-3 text-lg font-semibold">XNOVA Apps</h3>
      <div className="mb-3"><AppHostSwitch /></div>
      <div className="space-y-2">
        {APPS.map((a) => {
          const available = appUrl(a, host) !== null || (a.name === "Memexcorp" && host === "lovable");
          return (
            <button key={a.name} onClick={() => openApp(a)} className="flex w-full items-center gap-3 rounded-xl bg-white/5 p-2 text-left hover:bg-white/10">
              <span className="app-icon grid size-10 shrink-0 place-items-center rounded-xl text-lg" style={iconBg(a.hue)}>{a.icon}</span>
              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{a.name}</span><span className="block truncate text-[11px] text-white/60">{a.desc}</span><span className={`mt-0.5 block text-[10px] ${available ? "text-primary" : "text-muted-foreground"}`}>{available ? `Open ${host === "vercel" ? "Vercel" : "Lovable"} version` : `Not on ${host === "vercel" ? "Vercel" : "Lovable"} yet`}</span></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function RoomCard({ r, onPlay, children }: { r: RoomRow; onPlay: () => void; children?: React.ReactNode }) {
  const game = r.kind === "game";
  return (
    <div className="rounded-xl bg-white/5 p-3">
      <div className="flex items-start gap-2">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/10">{game ? <Gamepad2 className="size-4 text-primary" /> : <DoorOpen className="size-4 text-accent" />}</span>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{r.title}</p><p className="truncate text-[11px] text-white/60">by {r.owner_name} · {r.data.objects.length} objects</p></div>
      </div>
      <div className="mt-2 flex gap-1.5">
        <button onClick={onPlay} className="flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground"><Play className="size-3" /> {game ? "Play" : "Visit"}</button>
        {children}
      </div>
    </div>
  );
}

const OFFICIAL_WORLDS = [
  { id: "infinity", name: "Infinity NFT Gallery", desc: "ANOMALYXIS's endless gallery — or load any wallet's NFTs.", to: "/gallery", template: "infinity", bg: "linear-gradient(135deg,oklch(0.3 0.05 70),oklch(0.12 0.01 260))" },
  { id: "holomall", name: "HoloMall", desc: "Obsidian and gold store with the live catalog.", to: "/mall", template: "holomall", bg: "linear-gradient(135deg,oklch(0.42 0.09 82),oklch(0.14 0.01 80))" },
  { id: "boutique", name: "Boutique", desc: "Marble boutique with mannequins and vitrines.", to: "/boutique", template: "boutique", bg: "linear-gradient(135deg,oklch(0.55 0.05 80),oklch(0.25 0.02 60))" },
  { id: "museum", name: "Memexcorp Museum", desc: "Marble hall of 3D NFTs.", to: "/museum", template: "museum", bg: "linear-gradient(135deg,oklch(0.35 0.08 60),oklch(0.18 0.02 260))" },
];

function RoomsApp({ close }: { close: () => void }) {
  const nav = useNavigate();
  const q = useQuery({ queryKey: ["rooms", "published"], queryFn: listPublished });
  return (
    <div>
      <h3 className="mb-1 text-lg font-semibold">Worlds</h3>
      <p className="mb-2 text-[11px] font-semibold tracking-widest text-muted-foreground">OFFICIAL WORLDS · OPEN TEMPLATES</p>
      <div className="mb-4 space-y-2">{OFFICIAL_WORLDS.map((w) => (
        <div key={w.id} className="rounded-2xl p-3" style={{ background: w.bg }}>
          <p className="text-sm font-bold">{w.name}</p><p className="text-[11px] text-white/70">{w.desc}</p>
          <div className="mt-2 flex gap-2">
            <button onClick={() => { close(); window.location.assign(w.to); }} className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-black">Enter</button>
            <button onClick={() => { close(); nav({ to: "/create", search: { template: w.template } }); }} className="rounded-full bg-white/15 px-3 py-1 text-[11px]">Use as template</button>
          </div>
        </div>))}</div>
      <p className="mb-2 text-[11px] font-semibold tracking-widest text-muted-foreground">CITIZEN WORLDS</p>
      {q.isLoading && <p className="text-xs text-white/60">Loading…</p>}
      {q.data?.length === 0 && <p className="text-xs text-white/60">No public rooms yet. Be the first — open Studio.</p>}
      <div className="space-y-2">{q.data?.map((r) => <RoomCard key={r.id} r={r} onPlay={() => { close(); nav({ to: "/room/$id", params: { id: r.id } }); }} />)}</div>
    </div>
  );
}

function Studio({ close }: { close: () => void }) {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { user } = useSession();
  const q = useQuery({ queryKey: ["rooms", "mine", user?.id], queryFn: () => user ? listMine(user.id) : Promise.resolve([]), enabled: !!user });
  const del = useMutation({ mutationFn: deleteRoom, onSuccess: () => qc.invalidateQueries({ queryKey: ["rooms"] }) });
  const pub = useMutation({ mutationFn: ({ id, p }: { id: string; p: boolean }) => setPublished(id, p), onSuccess: () => qc.invalidateQueries({ queryKey: ["rooms"] }) });
  return (
    <div>
      <h3 className="mb-3 text-lg font-semibold">Studio</h3>
      <button onClick={() => { close(); nav({ to: "/create" }); }} className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground"><Plus className="size-4" /> New room or game</button>
      {!user && <p className="text-xs text-white/70">Sign in from Profile to see and manage your rooms.</p>}
      <div className="space-y-2">
        {q.data?.map((r) => (
          <RoomCard key={r.id} r={r} onPlay={() => { close(); nav({ to: "/room/$id", params: { id: r.id } }); }}>
            <button aria-label="Edit" onClick={() => { close(); nav({ to: "/create/$id", params: { id: r.id } }); }} className="rounded-full bg-white/10 p-1.5"><Pencil className="size-3" /></button>
            <button aria-label={r.published ? "Unpublish" : "Publish"} onClick={() => pub.mutate({ id: r.id, p: !r.published })} className="rounded-full bg-white/10 p-1.5">{r.published ? <Eye className="size-3 text-success" /> : <EyeOff className="size-3" />}</button>
            <button aria-label="Delete" onClick={() => { if (confirm(`Delete “${r.title}”?`)) del.mutate(r.id); }} className="ml-auto rounded-full bg-destructive/80 p-1.5"><Trash2 className="size-3" /></button>
          </RoomCard>
        ))}
      </div>
    </div>
  );
}

function MapApp({ onTeleport, pos }: { onTeleport?: ((x: number, z: number) => void) | undefined; pos?: { x: number; z: number } | undefined }) {
  const S = 170;
  const toPct = (v: number) => `${((v + S) / (2 * S)) * 100}%`;
  return (
    <div>
      <h3 className="mb-3 text-lg font-semibold">Nova City</h3>
      <div className="relative aspect-square overflow-hidden rounded-xl bg-[oklch(0.22_0.02_250)] ring-1 ring-white/10" style={{ backgroundImage: "linear-gradient(oklch(0.4 0.02 250 / .5) 1px, transparent 1px), linear-gradient(90deg, oklch(0.4 0.02 250 / .5) 1px, transparent 1px)", backgroundSize: "10% 10%" }}>
        <div className="absolute size-[30%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/15 ring-1 ring-primary/40" style={{ left: "50%", top: "50%" }} />
        {DISTRICTS.map((d) => (
          <button key={d.name} disabled={!onTeleport} onClick={() => onTeleport?.(d.x, d.z)} className="absolute -translate-x-1/2 -translate-y-1/2 rounded bg-black/60 px-1.5 py-0.5 text-[8px] font-bold tracking-wide hover:bg-primary hover:text-primary-foreground" style={{ left: toPct(d.x), top: toPct(d.z) }}>{d.name}</button>
        ))}
        {pos && <span className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-white" style={{ left: toPct(pos.x), top: toPct(pos.z) }} />}
      </div>
      <p className="mt-2 text-[11px] text-white/60">{onTeleport ? "Tap a district to fast-travel." : "Fast travel works in the city."}</p>
    </div>
  );
}

function About() {
  return (
    <div className="text-center">
      <div className="mx-auto mt-2 grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-primary to-accent font-display text-3xl font-bold text-primary-foreground shadow-xl">X</div>
      <h3 className="mt-4 text-2xl font-bold">{ABOUT.title}</h3>
      <p className="text-xs uppercase tracking-[0.25em] text-primary">{ABOUT.tagline}</p>
      <p className="mt-4 text-left text-sm leading-relaxed text-white/80">{ABOUT.body}</p>
      <div className="mt-4 grid grid-cols-3 gap-2 text-[11px]">
        {[["🏙️", "Explore"], ["🛠️", "Create"], ["🎮", "Play"]].map(([i, l]) => <div key={l} className="rounded-xl bg-white/5 p-2"><p className="text-xl">{i}</p>{l}</div>)}
      </div>
      <a href="/gallery" className="mt-4 block rounded-2xl bg-[linear-gradient(135deg,oklch(0.3_0.05_70),oklch(0.12_0.01_260))] p-4 text-left"><p className="text-[10px] font-semibold tracking-widest text-primary">ANOMALYXIS · INFINITY</p><p className="mt-1 text-base font-bold">Walk my NFT gallery</p><p className="text-xs text-white/70">Every NFT ANOMALYXIS owns across Ethereum, Polygon, Base and WAX.</p></a>
      <p className="mt-4 text-left text-xs font-semibold text-muted-foreground">POWERED BY</p>
      <PartnerLogos className="mt-2 text-left" />
      <p className="mt-4 text-[11px] text-white/50">Made by {ABOUT.creator} · {APPS.length} XNOVA apps</p>
    </div>
  );
}

function Profile({ close }: { close: () => void }) {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { user } = useSession();
  if (!user) return (
    <div className="text-center">
      <p className="mt-6 text-5xl">👤</p>
      <p className="mt-3 text-sm">Sign in to save, post and manage your rooms.</p>
      <button onClick={() => { close(); nav({ to: "/auth" }); }} className="mt-4 w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground">Sign in</button>
    </div>
  );
  return (
    <div className="text-center">
      <CitizenEditor />
      <p className="text-xs text-white/60">{user.email}</p>
      <button onClick={async () => { await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); close(); await nav({ to: "/auth", replace: true }); }} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-sm"><LogOut className="size-4" /> Sign out</button>
    </div>
  );
}

function Memexcorp({ launch }: { launch: (u: string, n: string) => void }) {
  const [group, setGroup] = useState<"Minigames" | "NFT markets" | "Stores" | "Metaverses">("Minigames");
  return <div><h3 className="text-lg font-semibold">MEMEXCORP</h3><div className="my-3 grid grid-cols-2 gap-1">{(["Minigames", "NFT markets", "Stores", "Metaverses"] as const).map((g) => <Button key={g} size="sm" variant={group === g ? "default" : "secondary"} onClick={() => setGroup(g)} className="text-[11px]">{g}</Button>)}</div><div className="space-y-2">{MEMEXCORP.filter((l) => l.group === group).map((l) => <Button key={l.name} variant="secondary" className="h-auto w-full justify-start whitespace-normal py-3 text-left text-xs" onClick={() => launch(l.url, l.name)}><span className="mr-1">{group === "Minigames" ? "🎮" : group === "NFT markets" ? "💎" : group === "Stores" ? "🛍️" : "🌐"}</span>{l.name}</Button>)}</div></div>;
}

function Settings() {
  const [first, setFirst] = useState(input.first);
  const [dist, setDist] = useState(input.dist);
  const prefs = useViewPreferences();
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Settings</h3>
      <label className="flex items-center justify-between rounded-xl bg-white/5 p-3 text-sm">First-person camera<input type="checkbox" checked={first} onChange={(e) => { input.first = e.target.checked; setFirst(e.target.checked); }} className="size-4 accent-[var(--primary)]" /></label>
      <label className="block rounded-xl bg-white/5 p-3 text-sm">Camera distance<input type="range" min={2.5} max={16} step={0.5} value={dist} onChange={(e) => { input.dist = +e.target.value; setDist(+e.target.value); }} className="mt-2 w-full accent-[var(--primary)]" /></label>
      <label className="flex items-center justify-between rounded-xl bg-white/5 p-3 text-sm">High graphics<input type="checkbox" checked={prefs.quality === "high"} onChange={(e) => viewPreferences.set({ quality: e.target.checked ? "high" : "balanced" })} className="size-4 accent-[var(--primary)]" /></label>
      <p className="px-1 text-[11px] text-white/60">Lighting and graphics settings only change your own screen.</p>
      <div className="rounded-xl bg-white/5 p-3 text-[11px] leading-relaxed text-white/70">WASD move · Shift sprint · Space jump · Drag to look · Scroll zoom · E interact · P phone</div>
    </div>
  );
}


function GamesApp({ close, launch }: { close: () => void; launch: (u: string, n: string) => void }) {
  const nav = useNavigate();
  const openApp = useOpenApp(launch, () => undefined);
  const chess = APPS.find((app) => app.name === "V Chess");
  const games = useQuery({ queryKey: ["rooms", "published"], queryFn: listPublished });
  const list = (games.data ?? []).filter((r) => r.kind === "game");
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold">Games</h2>
      {chess && <button onClick={() => openApp(chess)} className="flex w-full items-center gap-3 rounded-2xl bg-muted/60 p-4 text-left">
        <span className="text-3xl" aria-hidden="true">{chess.icon}</span>
        <span><span className="block text-[10px] font-semibold tracking-widest text-primary">FEATURED GAME</span><span className="mt-1 block text-base font-bold">{chess.name}</span><span className="block text-xs text-muted-foreground">{chess.desc}</span></span>
      </button>}
      <p className="pt-1 text-xs font-semibold text-muted-foreground">PLAYER GAMES</p>
      {games.isLoading && <p className="text-xs text-muted-foreground">Loading games…</p>}
      {games.isError && <p className="text-xs text-destructive">Couldn't load games.</p>}
      {!games.isLoading && !list.length && <p className="text-xs text-muted-foreground">No player games posted yet. Build one in Studio.</p>}
      {list.map((r) => <button key={r.id} onClick={() => { close(); nav({ to: "/room/$id", params: { id: r.id } }); }} className="flex w-full items-center gap-3 rounded-xl bg-muted/60 p-3 text-left"><Gamepad2 className="size-5 shrink-0 text-primary" /><span className="min-w-0"><span className="block truncate text-sm font-semibold">{r.title}</span><span className="block truncate text-[11px] text-muted-foreground">by {r.owner_name} · {r.plays} plays</span></span></button>)}
    </div>
  );
}

function ShopsApp({ close }: { close: () => void }) {
  const nav = useNavigate();
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold">Shops</h2>
      <button onClick={() => { close(); nav({ to: "/mall" }); }} className="block w-full overflow-hidden rounded-2xl bg-[linear-gradient(135deg,oklch(0.42_0.09_82),oklch(0.14_0.01_80))] p-4 text-left">
        <p className="text-[10px] font-semibold tracking-widest text-primary">FLAGSHIP · MEMEX CORP</p>
        <p className="mt-1 text-base font-bold">HoloMall</p>
        <p className="text-xs text-white/70">Walk the 3D gallery as your cute character and shop the live Printify catalog.</p>
      </button>
      <button onClick={() => { close(); nav({ to: "/boutique" }); }} className="block w-full overflow-hidden rounded-2xl bg-[linear-gradient(135deg,oklch(0.25_0.02_80),oklch(0.1_0.005_80))] p-4 text-left ring-1 ring-[oklch(0.8_0.1_82/30%)]">
        <p className="text-[10px] font-semibold tracking-widest text-primary">STORE TEMPLATE</p>
        <p className="mt-1 text-base font-bold">Boutique — open your own</p>
        <p className="text-xs text-white/70">A luxury 3D boutique template stocked with the live store: Men, Women and Accessories rooms.</p>
      </button>
      <p className="pt-1 text-xs font-semibold text-muted-foreground">POWERED BY</p>
      <PartnerLogos />
    </div>
  );
}
