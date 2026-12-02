import type { Object3D, Vector3 } from "three";
import type { RoomId } from "./lib/museum-store";
import { HALLS, HALL_LABEL, type HallId } from "./lib/nft-types";

/** Shared mutable state read every frame (kept out of React). */
export const input = { forward: 0, right: 0 };
export const interactables: Object3D[] = [];
/** The visitor's avatar, written by the Player every frame. */
export const avatar = { x: 0, z: 9.5, yaw: 0, moving: false, visible: false };

export const camBus: {
  flyTo: (room: RoomId) => void;
  enter: () => void;
  focusAt: (pos: Vector3, normal: Vector3, id: string) => void;
} = { flyTo: () => {}, enter: () => {}, focusAt: () => {} };

export const EYE = 1.7;
export const HALL_START = 10;
export const HALL_HALF_WIDTH = 6;
/** Direction of each hall from the rotunda centre: world dir = (sin a, cos a). My Creations faces the entrance. */
export const HALL_ANGLE = Object.fromEntries(HALLS.map((h, i) => [h, Math.PI + (i * Math.PI * 2) / HALLS.length])) as Record<HallId, number>;
/** Current hall lengths; grown by the layout as more works load. */
export const HALL_LEN: Record<HallId, number> = { creations: 25, ethereum: 25, polygon: 25, base: 25, wax: 25 };

function local(h: HallId, x: number, z: number) {
  const a = HALL_ANGLE[h];
  return { along: x * Math.sin(a) + z * Math.cos(a), across: x * Math.cos(a) - z * Math.sin(a) };
}

function roomPos(h: HallId): { label: string; pos: [number, number, number]; yaw: number } {
  const a = HALL_ANGLE[h];
  return { label: HALL_LABEL[h], pos: [Math.sin(a) * 14, EYE, Math.cos(a) * 14], yaw: a + Math.PI };
}

export const ROOMS: Record<RoomId, { label: string; pos: [number, number, number]; yaw: number }> = {
  atrium: { label: "Rotunda", pos: [0, EYE, 9], yaw: 0 },
  ...(Object.fromEntries(HALLS.map((h) => [h, roomPos(h)])) as Record<HallId, ReturnType<typeof roomPos>>),
};

export const OBSTACLES: [number, number, number][] = [[0, 0, 3.6]];

export function walkable(x: number, z: number): boolean {
  let inside = Math.hypot(x, z) < 12.3;
  if (!inside) {
    for (const h of HALLS) {
      const l = local(h, x, z);
      if (l.along > HALL_START && l.along < HALL_START + HALL_LEN[h] - 0.6 && Math.abs(l.across) < HALL_HALF_WIDTH - 1.4) {
        inside = true;
        break;
      }
    }
  }
  if (!inside) return false;
  for (const [ox, oz, or] of OBSTACLES) if (Math.hypot(x - ox, z - oz) < or + 0.35) return false;
  return true;
}

export function roomAt(x: number, z: number): RoomId {
  if (Math.hypot(x, z) < 12) return "atrium";
  for (const h of HALLS) {
    const l = local(h, x, z);
    if (l.along > 10 && Math.abs(l.across) < HALL_HALF_WIDTH) return h;
  }
  return "atrium";
}

/** Camera distance along a hall, in hall-local metres. */
export function alongOf(h: HallId, x: number, z: number) {
  return local(h, x, z).along;
}
