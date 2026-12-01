import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Text, Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import Avatar from "./Avatar";
import { createPlayer, type Player } from "./sim";
import { MAX_CITIZENS, NET_INTERVAL, normalizeLook, type CitizenLook } from "./citizen";
import CitizenActions from "./CitizenActions";
import { useSyncExternalStore } from "react";
import { isEmote } from "./emotes";
import { Button } from "@/components/ui/button";

export type Peer = CitizenLook & { id: string; userId: string | null; name: string; joined: number };
type Packet = { id: string; x: number; y: number; z: number; heading: number; moving: number; vy: number; grounded: boolean; emote?: string };
export type LiveRoom = ReturnType<typeof useLiveRoom>;
export function useLiveRoom(scope: string, player: Player, name: string, userId: string | null, look: CitizenLook) {
  const [peers, setPeers] = useState<Peer[]>([]);
  const [status, setStatus] = useState("Connecting");
  const [id] = useState(() => crypto.randomUUID());
  const [joined] = useState(() => Date.now());
  const current = useRef({ name, userId, look });
  current.current = { name, userId, look };
  const channelRef = useRef<RealtimeChannel | null>(null);
  const targets = useRef(new Map<string, Packet>());
  const roster = useRef(new Set<string>());
  useEffect(() => {
    const channel = supabase.channel(`xnova:${scope}`, { config: { broadcast: { self: false }, presence: { key: id } } });
    let ready = false, admitted = false, last = "", at = 0;
    const track = () => channel.track({ id, userId: current.current.userId, name: current.current.name.slice(0, 32), joined, ...current.current.look });
    channel.on("presence", { event: "sync" }, () => {
      const list = Object.entries(channel.presenceState<Peer>()).map(([key, rows]) => {
        const p = rows[0]; return { id: key, userId: typeof p?.userId === "string" ? p.userId : null, name: typeof p?.name === "string" ? p.name.slice(0, 32) : "Citizen", joined: typeof p?.joined === "number" ? p.joined : 0, ...normalizeLook(p) };
      }).sort((a, b) => a.joined - b.joined || a.id.localeCompare(b.id)).slice(0, MAX_CITIZENS);
      admitted = list.some((p) => p.id === id);
      roster.current = new Set(list.map((p) => p.id));
      for (const key of targets.current.keys()) if (!roster.current.has(key)) targets.current.delete(key);
      setPeers(list.filter((p) => p.id !== id));
      setStatus(admitted ? "Live" : "Full — choose another plaza");
    }).on("broadcast", { event: "state" }, ({ payload }) => {
      const v = payload as Packet;
      if (!roster.current.has(v.id) || v.id === id || ![v.x, v.y, v.z, v.heading, v.moving, v.vy].every(Number.isFinite) || Math.abs(v.x) > 1000 || Math.abs(v.z) > 1000) return;
      targets.current.set(v.id, v);
    }).subscribe((s) => {
      console.info("[net] channel:", s);
      ready = s === "SUBSCRIBED";
      if (ready) void track(); else setStatus(s === "CHANNEL_ERROR" || s === "TIMED_OUT" ? "Connection interrupted" : "Connecting");
    });
    channelRef.current = channel;
    const timer = setInterval(() => {
      if (!ready || !admitted || document.hidden) return;
      const packet: Packet = { id, x: Math.round(player.x * 100) / 100, y: Math.round(player.y * 100) / 100, z: Math.round(player.z * 100) / 100, heading: Math.round(player.heading * 100) / 100, moving: Math.round(player.moving * 10) / 10, vy: Math.round(player.vy * 10) / 10, grounded: player.grounded, ...(player.emote ? { emote: player.emote } : {}) };
      const value = JSON.stringify(packet), now = Date.now();
      if (value === last && now - at < 1000) return;
      last = value; at = now;
      void channel.send({ type: "broadcast", event: "state", payload: packet });
    }, NET_INTERVAL);
    return () => { clearInterval(timer); channelRef.current = null; roster.current.clear(); targets.current.clear(); void supabase.removeChannel(channel); };
  }, [scope, id, joined, player]);
  useEffect(() => { const c = channelRef.current; if (c?.state === "joined") void c.track({ id, userId, name: name.slice(0, 32), joined, ...look }); }, [id, joined, name, userId, look.robot_style, look.robot_color, look.character, look.top, look.bottom, look.hat, look.hatColor, look.glasses, look.model]);
  return { peers, status, targets, id, player };
}
const NEAR_IN = 3.5, NEAR_OUT = 5;
function Remote({ peer, live }: { peer: Peer; live: LiveRoom }) {
  const player = useMemo(() => createPlayer(), []);
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState(false);
  const shown = useRef(false);
  const close = useRef(false);
  const [near, setNear] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const label = useRef<import("three").Group>(null);
  useFrame((_, raw) => {
    const s = live.targets.current.get(peer.id); if (!s) return;
    if (!shown.current) { shown.current = true; setVisible(true); player.x = s.x; player.y = s.y; player.z = s.z; }
    const t = 1 - Math.exp(-12 * Math.min(raw, 0.05));
    const far = Math.hypot(player.x - s.x, player.z - s.z) > 6;
    for (const k of ["x", "y", "z"] as const) player[k] = far ? s[k] : player[k] + (s[k] - player[k]) * t;
    player.heading += Math.atan2(Math.sin(s.heading - player.heading), Math.cos(s.heading - player.heading)) * t;
    player.moving = s.moving; player.vy = s.vy; player.grounded = s.grounded; player.emote = isEmote(s.emote) ? s.emote : undefined;
    // Nearby citizens show their card automatically (with hysteresis so it does not flicker).
    const d = Math.hypot(player.x - live.player.x, player.z - live.player.z);
    if (!close.current && d < NEAR_IN) { close.current = true; setNear(true); } else if (close.current && d > NEAR_OUT) { close.current = false; setNear(false); setDismissed(false); }
    label.current?.position.set(player.x, player.y + 2.2, player.z);
  }, -1);
  const open = selected || near && !dismissed;
  useEffect(() => { if (open) card.show({ key: peer.id, userId: peer.userId, name: peer.name, style: peer.robot_style, close: () => { setSelected(false); setDismissed(true); } }); else card.hide(peer.id); }, [open, peer.id, peer.userId, peer.name, peer.robot_style]);
  useEffect(() => () => card.hide(peer.id), [peer.id]);
  return <><group onClick={(e) => { e.stopPropagation(); if (e.delta < 5) setSelected((v) => !v); }}><Suspense fallback={null}><Avatar npc player={player} hidden={!visible} character={peer.character} {...(peer.model ? { model: peer.model } : {})} clothes={{ top: peer.top ?? null, bottom: peer.bottom ?? null, hat: peer.hat ?? "none", glasses: peer.glasses ?? "none", hatColor: peer.hatColor ?? "#1f2430" }} tint={peer.robot_color} style={peer.robot_style} /></Suspense></group><group ref={label} visible={visible}>
    <Html center position-y={0.12} zIndexRange={[25, 20]}><Button variant="secondary" size="sm" className="h-6 max-w-40 truncate px-2 text-[10px]" aria-label={`View citizen ${peer.name}`} onClick={() => setSelected((v) => !v)}>{peer.name}</Button></Html>

  </group></>;
}
export default function Multiplayer({ live }: { live: LiveRoom }) { return <>{live.peers.map((p) => <Remote key={p.id} peer={p} live={live} />)}</>; }
// The citizen card renders in the normal page (not inside the 3D scene) so it keeps the app's data and sign-in context.
type Card = { key: string; userId: string | null; name: string; style: string; close: () => void };
let shown: Card | null = null;
const cardSubs = new Set<() => void>();
const card = {
  show(c: Card) { shown = c; cardSubs.forEach((f) => f()); },
  hide(key: string) { if (shown?.key === key) { shown = null; cardSubs.forEach((f) => f()); } },
};
export function CitizenCardOverlay() {
  const c = useSyncExternalStore((f) => { cardSubs.add(f); return () => { cardSubs.delete(f); }; }, () => shown, () => null);
  if (!c) return null;
  return <div className="pointer-events-auto absolute left-1/2 top-24 -translate-x-1/2"><CitizenActions userId={c.userId} name={c.name} style={c.style} close={() => { c.close(); card.hide(c.key); }} /></div>;
}
