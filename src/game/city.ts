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

/** Parked cars along the avenues just outside the plaza (rendering and collision share this list). */
export type ParkedCar = { x: number; z: number; rot: number; model: 0 | 1 };
export const CAR_LEN = 4.6, CAR_WID = 1.95, CAR_H = 1.5;
export const PARKED_CARS: ParkedCar[] = (() => {
  const out: ParkedCar[] = [];
  let k = 0;
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
    const along = 62 + i * 13;
    out.push({ x: 34 + side * 3.6, z: along, rot: 0, model: (k++ % 2) as 0 | 1 });
    out.push({ x: -34 + side * 3.6, z: -along, rot: Math.PI, model: (k++ % 2) as 0 | 1 });
    out.push({ x: along, z: -34 + side * 3.6, rot: Math.PI / 2, model: (k++ % 2) as 0 | 1 });
  }
  return out;
})();
/** Loop the driving cars follow (a square of avenues around the plaza), in the right-hand lane. */
export const DRIVE_LOOP = 68;
/** Help robot standing near the spawn. */
export const HELP_BOT = { x: 3.5, z: 12 };

export function citySolids(): Solid[] {
  const s: Solid[] = TOWERS.map((t) => ({ x: t.x, y: 0, z: t.z, w: t.w, h: t.h, d: t.d }));
  s.push({ x: 0, y: 0, z: 0, w: 9, h: 1.2, d: 9 }); // monument base
  s.push({ x: HUB.x, y: 0, z: HUB.z - 3, w: HUB.w, h: HUB.h, d: HUB.d - 6 });
  s.push(...solidsOf(PLAZA_OBJECTS));
  for (const c of PARKED_CARS) { const side = Math.abs(Math.sin(c.rot)) > 0.5; s.push({ x: c.x, y: 0, z: c.z, w: side ? CAR_LEN : CAR_WID, h: CAR_H, d: side ? CAR_WID : CAR_LEN }); }
  s.push({ x: HELP_BOT.x, y: 0, z: HELP_BOT.z, w: 0.9, h: 1.8, d: 0.9 });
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
