import type { Object3D } from "three";
import type { RoomId } from "@/lib/boutique-store";

/** Shared mutable state read every frame (kept out of React). */
export const input = { forward: 0, right: 0 };
export const interactables: Object3D[] = [];

export const camBus: {
  flyTo: (room: RoomId) => void;
  enter: () => void;
} = { flyTo: () => {}, enter: () => {} };

export const EYE = 1.7;
export const ROOMS: Record<RoomId, { label: string; pos: [number, number, number]; yaw: number }> = {
  atrium: { label: "Atrium", pos: [0, EYE, 9.5], yaw: 0 },
  men: { label: "Men", pos: [-13, EYE, 0], yaw: Math.PI / 2 },
  women: { label: "Women", pos: [13, EYE, 0], yaw: -Math.PI / 2 },
  accessories: { label: "Accessories", pos: [0, EYE, 13], yaw: Math.PI },
};

/** Round obstacles: podiums and planters. */
export const OBSTACLES: [number, number, number][] = [
  [0, 0, 3.6],
  [-7, 3, 1.3],
  [7, 3, 1.3],
  [-6.5, -7, 1.1],
  [6.5, -7, 1.1],
];

export function walkable(x: number, z: number): boolean {
  const r = Math.hypot(x, z);
  const inside =
    r < 12.3 ||
    (x < -10 && x > -35 && Math.abs(z) < 6.6) ||
    (x > 10 && x < 35 && Math.abs(z) < 6.6) ||
    (z > 10 && z < 35 && Math.abs(x) < 6.6);
  if (!inside) return false;
  for (const [ox, oz, or] of OBSTACLES) if (Math.hypot(x - ox, z - oz) < or + 0.35) return false;
  return true;
}

export function roomAt(x: number, z: number): RoomId {
  if (x < -12) return "men";
  if (x > 12) return "women";
  if (z > 12) return "accessories";
  return "atrium";
}
