import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Sun, Moon, Sunset, Hammer } from "lucide-react";
import Viewport from "./Viewport";
import Atmosphere from "./Atmosphere";
import CityScene, { HUB_DOOR, MAX_PORTALS, portalLayout, type PortalRoom } from "./CityScene";
import Avatar from "./Avatar";
import PlayerRig from "./PlayerRig";
import Phone from "./Phone";
import Browser from "./Browser";
import EmoteBar from "./EmoteBar";
import { createPlayer, type Player } from "./sim";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CITY_HALF, CITY_SOLIDS, DISTRICTS, HELP_BOT } from "./city";
import CityCars from "./CityCars";
import HelpBot from "./HelpBot";
import HelpPanel from "./HelpPanel";
import { usePhone } from "./phone-store";
import { listPublished } from "./rooms-api";
import { input } from "./input";
import { sfx } from "./sfx";
import { useSession, displayName } from "./session";
import type { Theme } from "./rooms";
import { storeProducts } from "./printify.functions";
import { useViewPreferences, viewPreferences } from "./view-preferences";
import Multiplayer, { CitizenCardOverlay, useLiveRoom } from "./Multiplayer";
import PlazaPeople from "./PlazaPeople";
import { useCitizen } from "./profile-api";
import { normalizeLook } from "./citizen";
import { useCharacter } from "./character-store";
import { useOutfit } from "./outfit-store";
import { SHOP_DOORS, type ShopId } from "./ShopPortals";
import { PartnerLogos } from "@/components/brand/PartnerLogos";
import { featuredNfts } from "./nft.functions";
import { browser } from "./browser-store";
import { FEATURED_MODELS, mergeGallery } from "./nft-models";
import { FEATURED_NFT_URLS } from "./nft-data";

type Near = { kind: "room"; i: number } | { kind: "hub" } | { kind: "shop"; id: ShopId } | { kind: "bot" } | null;
const THEMES: Theme[] = ["dusk", "night", "noon"];

export default function CityWorld() {
  const nav = useNavigate();
  const { user } = useSession();
  const player = useMemo(() => createPlayer(0, 0, 14), []);
  const phoneOpen = usePhone();
  const profile = useCitizen();
  const character = useCharacter();
  const outfit = useOutfit();
  const look = useMemo(() => ({ ...normalizeLook(profile.data), character, ...(outfit.top ? { top: outfit.top } : {}), ...(outfit.bottom ? { bottom: outfit.bottom } : {}), ...(outfit.hat !== "none" ? { hat: outfit.hat, hatColor: outfit.hatColor } : {}), ...(outfit.glasses !== "none" ? { glasses: outfit.glasses } : {}) }), [profile.data, character, outfit.top, outfit.bottom, outfit.hat, outfit.hatColor, outfit.glasses]);
  const [instance, setInstance] = useState("1");
  const name = profile.data?.display_name ?? (user ? displayName(user) : "Guest citizen");
  const live = useLiveRoom(`plaza-${instance}`, player, name, user?.id ?? null, look);
  const gallery = useQuery({ queryKey: ["featured-nfts"], queryFn: () => featuredNfts(), staleTime: Infinity, retry: 2 });
  const store = useQuery({ queryKey: ["store-products"], queryFn: () => storeProducts(), staleTime: 10 * 60_000, retry: 2 });
  const nfts = useMemo(() => mergeGallery(FEATURED_NFT_URLS, FEATURED_MODELS, gallery.data?.items), [gallery.data]);
  const { theme } = useViewPreferences();
  useEffect(() => { viewPreferences.load(); }, []);
  const cycleTheme = useCallback(() => viewPreferences.set({ theme: THEMES[(THEMES.indexOf(viewPreferences.get().theme) + 1) % THEMES.length] ?? "dusk" }), []);
  const [near, setNear] = useState<Near>(null);
  const [guide, setGuide] = useState(false);
  const [district, setDistrict] = useState("NOVA PLAZA");
  const nearRef = useRef<Near>(null);
  const q = useQuery({ queryKey: ["rooms", "published"], queryFn: listPublished });
  const rooms: PortalRoom[] = useMemo(() => (q.data ?? []).slice(0, MAX_PORTALS).map((r) => ({ id: r.id, title: r.title, owner: r.owner_name, game: r.kind === "game" })), [q.data]);
  const roomsRef = useRef(rooms);
  roomsRef.current = rooms;

  useEffect(() => { input.yaw = 0; input.enabled = true; }, []);
  useEffect(() => {
    input.enabled = !phoneOpen;
    if (phoneOpen) { input.keys.clear(); input.joy.x = 0; input.joy.y = 0; input.jump = false; }
    return () => { input.enabled = true; };
  }, [phoneOpen]);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const w = window as unknown as { __game?: unknown };
    w.__game = { player, input, live, browser, gallery: gallery.data, store: store.data, teleport: (x: number, z: number) => { player.x = x; player.z = z; } };
    return () => { delete w.__game; };
  }, [player, live.peers, live.status, gallery.data, store.data]);

  const act = useCallback(() => {
    const n = nearRef.current;
    if (!n) return;
    if (n.kind === "room") { const r = roomsRef.current[n.i]; if (r) { sfx.portal(); nav({ to: "/room/$id", params: { id: r.id } }); } }
    if (n.kind === "hub") { sfx.portal(); nav({ to: "/create" }); }
    if (n.kind === "shop") { sfx.portal(); nav({ to: n.id === "mall" ? "/mall" : "/boutique" }); }
    if (n.kind === "bot") { sfx.transform(); setGuide((g) => !g); }
  }, [nav]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (e.code === "KeyE") act();
      if (e.code === "KeyT") cycleTheme();
      if (e.code === "KeyV") input.first = !input.first;
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [act, cycleTheme]);

  const frame = useRef(0);
  const onStep = useCallback(() => {
    if (++frame.current % 6) return;
    let found: Near = null, best = 3.2;
    portalLayout(roomsRef.current.length).forEach((p, i) => { const d = Math.hypot(player.x - p.x, player.z - p.z); if (d < best && roomsRef.current[i]) { best = d; found = { kind: "room", i }; } });
    if (Math.hypot(player.x - HUB_DOOR.x, player.z - HUB_DOOR.z) < 4) found = { kind: "hub" };
    if (Math.hypot(player.x - HELP_BOT.x, player.z - HELP_BOT.z) < 2.6) found = { kind: "bot" };
    for (const d of SHOP_DOORS) if (Math.hypot(player.x - d.x, player.z - d.z) < 3.2) found = { kind: "shop", id: d.id };
    const prev = nearRef.current;
    if (JSON.stringify(prev) !== JSON.stringify(found)) { nearRef.current = found; setNear(found); if ((found as Near)?.kind !== "bot") setGuide(false); }
    let dn = "", dd = Infinity;
    for (const d of DISTRICTS) { const v = Math.hypot(player.x - d.x, player.z - d.z); if (v < dd) { dd = v; dn = d.name; } }
    setDistrict((o) => (o === dn ? o : dn));
  }, [player]);

  const teleport = useCallback((x: number, z: number) => { player.x = x; player.z = z; player.y = 0; player.vx = player.vz = 0; }, [player]);

  const label = near?.kind === "room" ? `Enter “${rooms[near.i]?.title}”` : near?.kind === "hub" ? "Enter Creator Hub — build a room or game" : near?.kind === "bot" ? (guide ? "Close the guide" : "Talk to NOVA, the city guide") : near?.kind === "shop" ? (near.id === "mall" ? "Enter HoloMall — MEMEX CORP flagship" : "Enter the Boutique — your own 3D store") : null;
  const ThemeIcon = theme === "dusk" ? Sunset : theme === "night" ? Moon : Sun;

  return (
    <Viewport
      paused={phoneOpen}
      overlay={
        <>
          <div className="absolute left-5 top-5 flex items-center gap-3">
            <div className="glass pointer-events-auto rounded-2xl px-4 py-3">
              <p className="font-display text-lg font-bold tracking-tight">XNOVA <span className="text-primary">CITY</span></p>
              <p className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground">{district}</p>
            </div>
          </div>
          <div className="absolute right-5 top-5 flex items-center gap-2">
            <button aria-label="Change my lighting" title="Only changes your own view" onClick={cycleTheme} className="glass pointer-events-auto rounded-full p-2.5"><ThemeIcon className="size-4 text-primary" /></button>
            <Link to="/create" aria-label="Create" className="glass pointer-events-auto flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold"><Hammer className="size-4 text-primary" /><span className="hidden sm:inline">Create</span></Link>
            {user ? <span className="glass pointer-events-auto max-w-36 truncate rounded-full px-4 py-2 text-sm">{name}</span> : <Link to="/auth" className="pointer-events-auto rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Sign in</Link>}
          </div>
          {label && (
            <div className="absolute bottom-24 left-1/2 -translate-x-1/2">
              <button onClick={act} className="glass pointer-events-auto flex items-center gap-3 rounded-full py-2 pl-2 pr-5 text-sm font-medium shadow-xl">
                <kbd className="grid size-8 place-items-center rounded-full bg-primary font-mono font-bold text-primary-foreground">E</kbd>{label}
              </button>
            </div>
          )}
          <div className="absolute bottom-5 left-5 hidden font-mono text-[10px] leading-5 text-foreground/70 sm:block">WASD move · SHIFT sprint · SPACE jump · DRAG look · E enter world · V camera · T time · P phone · 1-6 emotes</div>
          <PartnerLogos compact className="absolute right-5 top-[4.25rem] hidden lg:flex" />
          <EmoteBar player={player} />
          <CitizenCardOverlay />
          {guide && <HelpPanel close={() => setGuide(false)} teleport={teleport} />}
          <PlazaPeople live={live} instance={instance} setInstance={setInstance} />
          <Browser />
          <Phone onTeleport={teleport} playerPos={() => ({ x: player.x, z: player.z })} />
        </>
      }
    >
      <Atmosphere theme={theme} fogFar={340} shadowSize={50} />
      <CityScene theme={theme} rooms={rooms} nfts={nfts} products={store.data?.items ?? []} />
      <Suspense fallback={null}><Avatar character={look.character} player={player} tint={look.robot_color} style={look.robot_style} /></Suspense>
      <Suspense fallback={null}><CityCars /></Suspense>
      <Suspense fallback={null}><HelpBot player={player} near={near?.kind === "bot"} /></Suspense>
      <Multiplayer live={live} />
      <PlayerRig player={player} getSolids={() => CITY_SOLIDS} half={CITY_HALF} floor={0} onStep={onStep} />
      <ShadowFollow player={player} />
    </Viewport>
  );
}

/** Keeps the sun's shadow box centred on the player across the big city. */
function ShadowFollow({ player }: { player: Player }) {
  const { scene } = useThree();
  useFrame(() => {
    const sun = scene.children.find((c): c is THREE.DirectionalLight => c instanceof THREE.DirectionalLight);
    if (!sun) return;
    if (!sun.userData["base"]) sun.userData["base"] = sun.position.clone();
    const b = sun.userData["base"] as THREE.Vector3;
    sun.position.set(player.x + b.x, b.y, player.z + b.z);
    sun.target.position.set(player.x, 0, player.z);
    sun.target.updateMatrixWorld();
  });
  return null;
}
