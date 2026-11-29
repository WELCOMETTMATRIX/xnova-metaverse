// Room data model, catalog and minigame rules. Pure TypeScript.
import type { Player, Solid } from "./sim";

export type ObjType =
  | "floor" | "wall" | "box" | "pillar" | "ramp" | "platform" | "glass"
  | "tree" | "lamp" | "screen" | "sofa" | "plant" | "statue" | "webview" | "nft"
  | "coin" | "goal" | "hazard" | "jumppad" | "checkpoint" | "spawn" | "portal";

export type RoomObject = {
  id: string; type: ObjType;
  x: number; y: number; z: number;
  rot: number; // quarter turns
  w: number; h: number; d: number;
  color: string;
  text?: string; // screen text or portal url
  move?: number; // platform: travel distance on x (0 = static)
  image?: string;
  model?: string;
  nftName?: string;
};

export type Theme = "dusk" | "noon" | "night" | "studio";
export type RoomSettings = { theme: Theme; timeLimit: number; requireAllCoins: boolean };
export type RoomData = { objects: RoomObject[]; settings: RoomSettings };

export type CatalogItem = { type: ObjType; label: string; group: "Build" | "Decor" | "Game"; w: number; h: number; d: number; color: string; solid: boolean };

export const CATALOG: CatalogItem[] = [
  { type: "floor", label: "Floor", group: "Build", w: 8, h: 0.3, d: 8, color: "#8a8f98", solid: true },
  { type: "wall", label: "Wall", group: "Build", w: 6, h: 3.5, d: 0.3, color: "#d8d2c4", solid: true },
  { type: "glass", label: "Glass wall", group: "Build", w: 6, h: 3.5, d: 0.15, color: "#9fd3e6", solid: true },
  { type: "box", label: "Block", group: "Build", w: 2, h: 2, d: 2, color: "#c46b3c", solid: true },
  { type: "pillar", label: "Pillar", group: "Build", w: 0.8, h: 4, d: 0.8, color: "#e9e4d8", solid: true },
  { type: "ramp", label: "Ramp", group: "Build", w: 2.5, h: 1.5, d: 4, color: "#7d8a7a", solid: true },
  { type: "platform", label: "Platform", group: "Build", w: 3, h: 0.4, d: 3, color: "#e0b64b", solid: true },
  { type: "tree", label: "Tree", group: "Decor", w: 1.5, h: 4, d: 1.5, color: "#4f7a45", solid: true },
  { type: "plant", label: "Plant", group: "Decor", w: 0.7, h: 1.2, d: 0.7, color: "#5b8f4e", solid: false },
  { type: "lamp", label: "Lamp", group: "Decor", w: 0.4, h: 3.2, d: 0.4, color: "#f2c97d", solid: true },
  { type: "sofa", label: "Sofa", group: "Decor", w: 2.4, h: 0.9, d: 1, color: "#3d4a6b", solid: true },
  { type: "screen", label: "Screen", group: "Decor", w: 4, h: 2.4, d: 0.2, color: "#14181f", solid: true },
  { type: "webview", label: "Webview", group: "Decor", w: 4, h: 2.5, d: 0.2, color: "#264453", solid: true },
  { type: "nft", label: "3D NFT", group: "Decor", w: 2.5, h: 2.5, d: 2.5, color: "#d6b875", solid: true },
  { type: "statue", label: "Statue", group: "Decor", w: 1.2, h: 3, d: 1.2, color: "#c9a96e", solid: true },
  { type: "spawn", label: "Spawn", group: "Game", w: 1.4, h: 0.1, d: 1.4, color: "#4fb0ff", solid: false },
  { type: "coin", label: "Coin", group: "Game", w: 0.7, h: 0.7, d: 0.7, color: "#ffcc33", solid: false },
  { type: "goal", label: "Goal", group: "Game", w: 2, h: 3, d: 2, color: "#47d18c", solid: false },
  { type: "hazard", label: "Hazard", group: "Game", w: 2, h: 0.3, d: 2, color: "#e8483b", solid: false },
  { type: "jumppad", label: "Jump pad", group: "Game", w: 1.4, h: 0.2, d: 1.4, color: "#a46bff", solid: false },
  { type: "checkpoint", label: "Checkpoint", group: "Game", w: 1.4, h: 2.4, d: 1.4, color: "#4fd6e0", solid: false },
  { type: "portal", label: "Portal", group: "Game", w: 2, h: 3, d: 0.4, color: "#ff8a3d", solid: false },
];

export const catalogFor = (t: ObjType): CatalogItem => { const item = CATALOG.find((c) => c.type === t) ?? CATALOG[0]; if (!item) throw new Error("Catalog is empty"); return item; };

export const DEFAULT_SETTINGS: RoomSettings = { theme: "dusk", timeLimit: 0, requireAllCoins: true };

let counter = 0;
export function newId(): string { counter += 1; return `${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`; }

export function makeObject(type: ObjType, x: number, z: number, y = 0): RoomObject {
  const c = catalogFor(type);
  return { id: newId(), type, x, y, z, rot: 0, w: c.w, h: c.h, d: c.d, color: c.color, ...(type === "screen" ? { text: "WELCOME" } : type === "webview" ? { text: "https://worlds.bueno.art/77q4rhuc/x24" } : {}) };
}

export function starterRoom(): RoomData {
  return {
    settings: { ...DEFAULT_SETTINGS },
    objects: [
      { ...makeObject("floor", 0, 0, -0.3), w: 24, d: 24, h: 0.3, color: "#6f747c" },
      makeObject("spawn", 0, 6),
      { ...makeObject("wall", 0, -12), w: 24 },
      makeObject("screen", 0, -11.7, 0.6),
      makeObject("sofa", -3, -6), makeObject("sofa", 3, -6),
      makeObject("plant", -10, -10), makeObject("plant", 10, -10),
      makeObject("lamp", -10, 10), makeObject("lamp", 10, 10),
    ],
  };
}

/** Normalizes untrusted JSON from the database into a RoomData. */
export function parseRoomData(raw: unknown): RoomData {
  const r = (raw ?? {}) as Partial<RoomData>;
  const objects = Array.isArray(r.objects) ? r.objects.filter((o): o is RoomObject => !!o && typeof o === "object" && "type" in o) : [];
  return { objects, settings: { ...DEFAULT_SETTINGS, ...(r.settings ?? {}) } };
}

/** Footprint after quarter-turn rotation. */
export function footprint(o: RoomObject): { w: number; d: number } {
  return o.rot % 2 === 0 ? { w: o.w, d: o.d } : { w: o.d, d: o.w };
}

export function solidsOf(objects: RoomObject[], time = 0): Solid[] {
  const out: Solid[] = [];
  for (const o of objects) {
    if (!catalogFor(o.type).solid) continue;
    const f = footprint(o);
    const x = o.x + platformOffset(o, time);
    if (o.type === "tree" || o.type === "lamp" || o.type === "statue") { out.push({ x, y: o.y, z: o.z, w: Math.min(f.w, 0.6), h: o.h, d: Math.min(f.d, 0.6) }); continue; }
    out.push({ x, y: o.y, z: o.z, w: f.w, h: o.h, d: f.d, ...(o.type === "ramp" ? { ramp: o.rot } : {}) });
  }
  return out;
}

export function platformOffset(o: RoomObject, time: number): number {
  return o.type === "platform" && o.move ? Math.sin(time * 0.8) * o.move : 0;
}

export function spawnOf(objects: RoomObject[]): { x: number; y: number; z: number } {
  const s = objects.find((o) => o.type === "spawn");
  return s ? { x: s.x, y: s.y + 0.1, z: s.z } : { x: 0, y: 0, z: 0 };
}

// ---------- Minigame rules ----------
export const COIN_RADIUS = 1.1;
export const PAD_SPEED = 15;
export const FALL_LIMIT = -25;

export type GameState = { time: number; collected: string[]; coinsTotal: number; deaths: number; won: boolean; lost: boolean; respawn: { x: number; y: number; z: number } };
export type GameEvent = "coin" | "win" | "death" | "jump" | "checkpoint" | "lose" | "portal";

export function createGame(data: RoomData): GameState {
  return { time: 0, collected: [], coinsTotal: data.objects.filter((o) => o.type === "coin").length, deaths: 0, won: false, lost: false, respawn: spawnOf(data.objects) };
}

const inside = (o: RoomObject, p: Player, pad = 0) => {
  const f = footprint(o);
  return Math.abs(p.x - o.x) < f.w / 2 + pad && Math.abs(p.z - o.z) < f.d / 2 + pad && p.y >= o.y - 0.5 && p.y <= o.y + Math.max(o.h, 0.5) + 0.3;
};

/** Advances the minigame. Mutates player on death/jump; returns events for sound and UI. */
export function stepGame(g: GameState, data: RoomData, p: Player, dt: number): { events: GameEvent[]; portal?: string } {
  const events: GameEvent[] = [];
  if (g.won || g.lost) return { events };
  g.time += dt;
  let portal: string | undefined;
  for (const o of data.objects) {
    switch (o.type) {
      case "coin":
        if (!g.collected.includes(o.id) && Math.hypot(p.x - o.x, p.z - o.z) < COIN_RADIUS && Math.abs(p.y + 0.8 - (o.y + 0.8)) < 1.6) { g.collected.push(o.id); events.push("coin"); }
        break;
      case "goal":
        if (inside(o, p) && (!data.settings.requireAllCoins || g.collected.length >= g.coinsTotal)) { g.won = true; events.push("win"); }
        break;
      case "hazard":
        if (inside(o, p, -0.1) && p.y <= o.y + o.h + 0.05) { kill(g, p); events.push("death"); }
        break;
      case "jumppad":
        if (inside(o, p, -0.1) && p.y <= o.y + o.h + 0.1 && p.vy <= 0) { p.vy = PAD_SPEED; p.grounded = false; p.y += 0.05; events.push("jump"); }
        break;
      case "checkpoint":
        if (inside(o, p) && (g.respawn.x !== o.x || g.respawn.z !== o.z)) { g.respawn = { x: o.x, y: o.y, z: o.z }; events.push("checkpoint"); }
        break;
      case "portal":
        if (o.text && inside(o, p, 0.3)) { portal = o.text; events.push("portal"); }
        break;
      default:
        break;
    }
  }
  if (p.y < FALL_LIMIT) { kill(g, p); events.push("death"); }
  if (data.settings.timeLimit > 0 && g.time >= data.settings.timeLimit && !g.won) { g.lost = true; events.push("lose"); }
  return portal ? { events, portal } : { events };
}

function kill(g: GameState, p: Player) {
  g.deaths += 1;
  p.x = g.respawn.x; p.y = g.respawn.y + 0.1; p.z = g.respawn.z; p.vx = p.vy = p.vz = 0; p.grounded = false;
}

export const isGame = (data: RoomData) => data.objects.some((o) => o.type === "coin" || o.type === "goal" || o.type === "hazard");
