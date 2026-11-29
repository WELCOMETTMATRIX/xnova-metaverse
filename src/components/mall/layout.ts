// Pure layout + collision for the mall. No React / three imports.
export type Box = { minX: number; maxX: number; minZ: number; maxZ: number };
export type Slot = { x: number; z: number; rotY: number; kind: "plinth" | "wall" };

export const STORE = { minX: -26, maxX: 26, minZ: -96, maxZ: -22, doorHalf: 9 };
export const ATRIUM_R = 46;
export const PODIUM_R = 4.6;
export const PLAYER_R = 0.45;
export const PEDESTAL_R = 1.15;

export function productSlots(count: number): Slot[] {
  const slots: Slot[] = [];
  // Curated gallery floor plan: wide central chandelier boulevard flanked by
  // marble island plinths and museum-framed wall bays along both side walls.
  const rows = 11;
  for (let row = 0; slots.length < count && row < rows; row++) {
    const z = -29 - row * 6.0;
    const rowSlots: Slot[] = [
      { x: -7.6, z, rotY: Math.PI / 6, kind: "plinth" },
      { x: 7.6, z, rotY: -Math.PI / 6, kind: "plinth" },
      { x: -16.2, z, rotY: Math.PI / 8, kind: "plinth" },
      { x: 16.2, z, rotY: -Math.PI / 8, kind: "plinth" },
      { x: STORE.minX + 0.42, z, rotY: Math.PI / 2, kind: "wall" },
      { x: STORE.maxX - 0.42, z, rotY: -Math.PI / 2, kind: "wall" },
    ];
    for (const s of rowSlots) {
      if (slots.length >= count) break;
      slots.push(s);
    }
  }
  return slots;
}

export function wallBoxes(): Box[] {
  const t = 0.6;
  const { minX, maxX, minZ, maxZ, doorHalf } = STORE;
  return [
    { minX, maxX, minZ: minZ - t, maxZ: minZ },
    { minX: minX - t, maxX: minX, minZ, maxZ },
    { minX: maxX, maxX: maxX + t, minZ, maxZ },
    { minX, maxX: -doorHalf, minZ: maxZ, maxZ: maxZ + t },
    { minX: doorHalf, maxX, minZ: maxZ, maxZ: maxZ + t },
  ];
}

export function resolveCollision(x: number, z: number, boxes: Box[], pillars: Slot[]): [number, number] {
  // Keep inside atrium circle unless inside the store footprint
  const inStore = x > STORE.minX && x < STORE.maxX && z < STORE.maxZ + 1 && z > STORE.minZ;
  if (!inStore) {
    const d = Math.hypot(x, z);
    if (d > ATRIUM_R - PLAYER_R) {
      const k = (ATRIUM_R - PLAYER_R) / d;
      x *= k; z *= k;
    }
    // Central marble bonsai podium
    const pr = PODIUM_R + PLAYER_R;
    if (d < pr && d > 1e-5) {
      const k = pr / d;
      x *= k; z *= k;
    }
  }
  for (const b of boxes) {
    const cx = Math.max(b.minX, Math.min(x, b.maxX));
    const cz = Math.max(b.minZ, Math.min(z, b.maxZ));
    const dx = x - cx, dz = z - cz;
    const d = Math.hypot(dx, dz);
    if (d < PLAYER_R) {
      if (d > 1e-5) { x = cx + (dx / d) * PLAYER_R; z = cz + (dz / d) * PLAYER_R; }
      else z = b.maxZ + PLAYER_R;
    }
  }
  for (const p of pillars) {
    if (p.kind === "wall") continue;
    const dx = x - p.x, dz = z - p.z;
    const d = Math.hypot(dx, dz);
    const r = PEDESTAL_R + PLAYER_R;
    if (d < r && d > 1e-5) { x = p.x + (dx / d) * r; z = p.z + (dz / d) * r; }
  }
  return [x, z];
}
