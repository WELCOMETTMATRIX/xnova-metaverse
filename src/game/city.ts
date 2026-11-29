// Deterministic city layout shared by rendering and collision.
import type { Solid } from "./sim";
import { makeObject, solidsOf, type RoomObject } from "./rooms";

export type Tower = { x: number; z: number; w: number; d: number; h: number; style: number; crown: number };
export const BLOCK = 34;
export const ROAD = 10;
export const CITY_HALF = 170;

function rng(seed: number) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function createTowers(): Tower[] {
  const rnd = rng(11);
  const out: Tower[] = [];
  for (let bx = -5; bx <= 4; bx++) for (let bz = -5; bz <= 4; bz++) {
    const cx = bx * BLOCK + BLOCK / 2, cz = bz * BLOCK + BLOCK / 2;
    const dist = Math.hypot(cx, cz);
    if (dist < 52) continue; // central plaza
    if (Math.abs(cx - 51) < 1 && Math.abs(cz + 17) < 1) continue; // creator hub lot
    const lot = (BLOCK - ROAD) / 2;
    const n = rnd() > 0.55 ? 1 : 4;
    for (let k = 0; k < n; k++) {
      const big = n === 1;
      const w = big ? lot * 1.7 : lot * (0.72 + rnd() * 0.2);
      const d = big ? lot * 1.7 : lot * (0.72 + rnd() * 0.2);
      const ox = big ? 0 : (k % 2 ? 1 : -1) * lot / 2;
      const oz = big ? 0 : (k < 2 ? 1 : -1) * lot / 2;
      const tall = dist < 110 ? 40 + rnd() * 90 : 14 + rnd() * 40;
      out.push({ x: cx + ox, z: cz + oz, w, d, h: big ? tall * 1.2 : tall * 0.7, style: Math.floor(rnd() * 4), crown: rnd() });
    }
  }
  return out;
}
export const TOWERS = createTowers();

export const HUB = { x: 51, z: -17, w: 18, d: 14, h: 16 };

export const PORTAL_RING = 32;
export const PLAZA_OBJECTS: RoomObject[] = [-1, 1].flatMap((side) => [
  { ...makeObject("sofa", side * 14, 6), rot: side === 1 ? 1 : 3, w: 4, color: side === 1 ? "#436874" : "#744454" },
  { ...makeObject("sofa", side * 14, 12), rot: side === 1 ? 1 : 3, w: 4, color: side === 1 ? "#436874" : "#744454" },
  { ...makeObject("box", side * 11, 9), w: 1.8, h: 0.6, d: 2.5, color: "#c8cbd0" },
  makeObject("plant", side * 16, 3), makeObject("plant", side * 16, 15),
]);

export function citySolids(): Solid[] {
  const s: Solid[] = TOWERS.map((t) => ({ x: t.x, y: 0, z: t.z, w: t.w, h: t.h, d: t.d }));
  s.push({ x: 0, y: 0, z: 0, w: 9, h: 1.2, d: 9 }); // monument base
  s.push({ x: HUB.x, y: 0, z: HUB.z - 3, w: HUB.w, h: HUB.h, d: HUB.d - 6 });
  s.push(...solidsOf(PLAZA_OBJECTS));
  return s;
}
export const CITY_SOLIDS = citySolids();

export const DISTRICTS = [
  { name: "NOVA PLAZA", x: 0, z: 14 },
  { name: "CREATOR HUB", x: 51, z: -6 },
  { name: "FINANCIAL DISTRICT", x: 0, z: -85 },
  { name: "WEST HARBOR", x: -90, z: 0 },
  { name: "SOUTH GATE", x: 0, z: 95 },
] as const;
