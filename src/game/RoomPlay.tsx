import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Coins, Timer, Skull, RotateCcw, Trophy, SunMoon } from "lucide-react";
import { nextRoomLighting, roomLighting, useViewPreferences, viewPreferences } from "./view-preferences";
import { useFrame } from "@react-three/fiber";
import Viewport from "./Viewport";
import Atmosphere from "./Atmosphere";
import Avatar from "./Avatar";
import EmoteBar from "./EmoteBar";
import PlayerRig from "./PlayerRig";
import RoomObjectMesh from "./RoomObjects";
import Browser from "./Browser";
import Phone from "./Phone";
import { createPlayer } from "./sim";
import { createGame, isGame, solidsOf, spawnOf, stepGame, type RoomData } from "./rooms";
import { input } from "./input";
import { sfx } from "./sfx";
import { browser } from "./browser-store";
import { useSession, displayName } from "./session";
import { useCitizen } from "./profile-api";
import { normalizeLook } from "./citizen";
import { useCharacter } from "./character-store";
import { useOutfit } from "./outfit-store";
import Multiplayer, { CitizenCardOverlay, useLiveRoom } from "./Multiplayer";

type Hud = { coins: number; total: number; time: number; deaths: number; won: boolean; lost: boolean };

/** Plays a room: walking, collisions and minigame rules. Used by the room page and editor test mode. */
export default function RoomPlay({ data, title, topLeft, phone = true, roomId }: { data: RoomData; title: string; topLeft?: React.ReactNode; phone?: boolean; roomId?: string }) {
  const [run, setRun] = useState(0);
  const prefs = useViewPreferences();
  useEffect(() => { viewPreferences.load(); }, []);
  const spawn = useMemo(() => spawnOf(data.objects), [data]);
  const player = useMemo(() => createPlayer(spawn.x, spawn.y, spawn.z), [spawn, run]); // eslint-disable-line react-hooks/exhaustive-deps
  const { user } = useSession();
  const citizen = useCitizen();
  const character = useCharacter();
  const outfit = useOutfit();
  const look = useMemo(() => ({ ...normalizeLook(citizen.data), character, ...(outfit.top ? { top: outfit.top } : {}), ...(outfit.bottom ? { bottom: outfit.bottom } : {}), ...(outfit.hat !== "none" ? { hat: outfit.hat, hatColor: outfit.hatColor } : {}), ...(outfit.glasses !== "none" ? { glasses: outfit.glasses } : {}) }), [citizen.data, character, outfit.top, outfit.bottom, outfit.hat, outfit.hatColor, outfit.glasses]);
  const game = useMemo(() => createGame(data), [data, run]); // eslint-disable-line react-hooks/exhaustive-deps
  const [hud, setHud] = useState<Hud>({ coins: 0, total: game.coinsTotal, time: 0, deaths: 0, won: false, lost: false });
  const [collected, setCollected] = useState<string[]>([]);
  const clock = useRef(0);
  const floor = data.objects.some((o) => o.type === "floor") ? null : 0;
  const playable = isGame(data);
  useEffect(() => { input.yaw = 0; input.enabled = true; setCollected([]); }, [run]);

  const frame = useRef(0);
  const onStep = useCallback((dt: number) => {
    const r = stepGame(game, data, player, dt);
    for (const e of r.events) sfx[e]?.();
    if (r.events.includes("coin")) setCollected([...game.collected]);
    if (r.portal) { const url = r.portal; browser.openTab(url.startsWith("http") ? url : `https://${url}`, "Portal"); player.z += 2.5; }
    if (++frame.current % 8 === 0 || r.events.length) setHud({ coins: game.collected.length, total: game.coinsTotal, time: game.time, deaths: game.deaths, won: game.won, lost: game.lost });
    if (game.won || game.lost) input.enabled = false;
  }, [game, data, player]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.code === "KeyR" && !(e.target instanceof HTMLInputElement)) setRun((n) => n + 1); if (e.code === "KeyV") input.first = !input.first; };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const limit = data.settings.timeLimit;
  const shown = limit > 0 ? Math.max(0, limit - hud.time) : hud.time;
  return (
    <Viewport
      overlay={
        <>
          <div className="absolute left-5 top-5 flex flex-wrap items-center gap-2">{topLeft}<div className="glass rounded-2xl px-4 py-2.5"><p className="font-display text-sm font-semibold">{title}</p></div><button onClick={() => viewPreferences.set({ roomTheme: nextRoomLighting(prefs.roomTheme) })} title="Only changes your own view" className="glass pointer-events-auto flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold capitalize"><SunMoon className="size-4 text-primary" />My lighting: {prefs.roomTheme === "room" ? "room default" : prefs.roomTheme}</button></div>
          {playable && (
            <div className="absolute left-1/2 top-5 flex -translate-x-1/2 gap-2 font-mono text-sm">
              {hud.total > 0 && <span className="glass flex items-center gap-2 rounded-full px-4 py-2"><Coins className="size-4 text-primary" />{hud.coins}/{hud.total}</span>}
              <span className="glass flex items-center gap-2 rounded-full px-4 py-2"><Timer className="size-4 text-accent" />{shown.toFixed(1)}s</span>
              <span className="glass flex items-center gap-2 rounded-full px-4 py-2"><Skull className="size-4 text-destructive" />{hud.deaths}</span>
              <button onClick={() => setRun((n) => n + 1)} aria-label="Restart" className="glass pointer-events-auto rounded-full px-3"><RotateCcw className="size-4" /></button>
            </div>
          )}
          {(hud.won || hud.lost) && (
            <div className="absolute inset-0 grid place-items-center bg-background/40 backdrop-blur-sm">
              <div className="glass pointer-events-auto rounded-3xl px-10 py-8 text-center">
                {hud.won ? <Trophy className="mx-auto size-12 text-primary" /> : <Timer className="mx-auto size-12 text-destructive" />}
                <h2 className="mt-3 text-3xl font-bold">{hud.won ? "Level complete!" : "Time's up"}</h2>
                <p className="mt-2 font-mono text-sm text-muted-foreground">{hud.time.toFixed(2)}s · {hud.coins}/{hud.total} coins · {hud.deaths} falls</p>
                <button onClick={() => setRun((n) => n + 1)} className="mt-6 rounded-full bg-primary px-6 py-2.5 font-semibold text-primary-foreground">Play again</button>
              </div>
            </div>
          )}
          <Browser />
          <EmoteBar player={player} />
          <CitizenCardOverlay />
          {phone && <Phone />}
        </>
      }
    >
      <Atmosphere theme={roomLighting(prefs.roomTheme, data.settings.theme)} fogFar={220} shadowSize={40} />
      {data.objects.map((o) => <RoomObjectMesh key={o.id} obj={o} collected={collected.includes(o.id)} />)}
      {floor === 0 && <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[400, 400]} /><meshStandardMaterial color="#3c4048" roughness={0.9} /></mesh>}
      <Suspense fallback={null}><Avatar character={look.character} key={run} player={player} tint={look.robot_color} style={look.robot_style} /></Suspense>
      {roomId && <RoomCitizens player={player} roomId={roomId} name={citizen.data?.display_name ?? displayName(user)} userId={user?.id ?? null} look={look} />}
      <ClockSync r={clock} />
      <PlayerRig player={player} getSolids={() => solidsOf(data.objects, clock.current)} half={150} floor={floor} onStep={onStep} />
    </Viewport>
  );
}

function ClockSync({ r }: { r: React.MutableRefObject<number> }) {
  useFrame((s) => { r.current = s.clock.elapsedTime; });
  return null;
}

function RoomCitizens({ player, roomId, name, userId, look }: { player: import("./sim").Player; roomId: string; name: string; userId: string | null; look: import("./citizen").CitizenLook }) {
  const live = useLiveRoom(`room-${roomId}`, player, name, userId, look);
  return <Multiplayer live={live} />;
}
