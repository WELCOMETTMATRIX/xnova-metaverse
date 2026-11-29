// Player physics: no React or three.js, so feel constants stay testable.
export const SPEED = 4.2;
export const SPRINT = 1.9;
export const ACCEL = 14;
export const TURN_LERP = 14;
export const GRAVITY = 24;
export const JUMP_SPEED = 8;
export const STEP_UP = 0.45;
export const PLAYER_RADIUS = 0.35;
export const PLAYER_HEIGHT = 1.7;

/** Axis-aligned solid. y is the bottom. ramp: direction the slope rises toward (0:+z 1:+x 2:-z 3:-x). */
export type Solid = { x: number; y: number; z: number; w: number; h: number; d: number; ramp?: number };
export type Player = { x: number; y: number; z: number; vx: number; vy: number; vz: number; heading: number; moving: number; grounded: boolean; emote?: string | undefined };
export type Input = { fwd: number; right: number; sprint: boolean; jump: boolean };

export const createPlayer = (x = 0, y = 0, z = 0): Player => ({ x, y, z, vx: 0, vy: 0, vz: 0, heading: Math.PI, moving: 0, grounded: true });

/** Height of the surface of one solid at (x,z), or -Infinity when outside its footprint. */
export function surfaceAt(s: Solid, x: number, z: number): number {
  const lx = x - s.x, lz = z - s.z;
  if (Math.abs(lx) > s.w / 2 + PLAYER_RADIUS * 0.5 || Math.abs(lz) > s.d / 2 + PLAYER_RADIUS * 0.5) return -Infinity;
  if (s.ramp === undefined) return s.y + s.h;
  const r = ((s.ramp % 4) + 4) % 4;
  const t = r === 0 ? (lz + s.d / 2) / s.d : r === 1 ? (lx + s.w / 2) / s.w : r === 2 ? (s.d / 2 - lz) / s.d : (s.w / 2 - lx) / s.w;
  return s.y + s.h * Math.min(1, Math.max(0, t));
}

export function groundAt(solids: Solid[], x: number, z: number, y: number, floor = 0): number {
  let g = floor;
  for (const s of solids) {
    const top = surfaceAt(s, x, z);
    if (top <= y + STEP_UP && top > g) g = top;
  }
  return g;
}

function blocked(solids: Solid[], x: number, z: number, y: number): boolean {
  for (const s of solids) {
    if (Math.abs(x - s.x) >= s.w / 2 + PLAYER_RADIUS || Math.abs(z - s.z) >= s.d / 2 + PLAYER_RADIUS) continue;
    if (s.ramp !== undefined) {
      if (surfaceAt(s, x, z) > y + STEP_UP) return true;
      continue;
    }
    const top = s.y + s.h;
    if (s.y < y + PLAYER_HEIGHT && top > y + STEP_UP) return true;
  }
  return false;
}

export function stepPlayer(p: Player, input: Input, camYaw: number, rawDt: number, solids: Solid[], half = 200, floor: number | null = 0) {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const len = Math.hypot(input.fwd, input.right);
  const f = input.fwd / Math.max(1, len), r = input.right / Math.max(1, len);
  const dx = -Math.sin(camYaw) * f + Math.cos(camYaw) * r;
  const dz = -Math.cos(camYaw) * f - Math.sin(camYaw) * r;
  const speed = SPEED * (input.sprint ? SPRINT : 1);
  const blend = 1 - Math.exp(-ACCEL * dt);
  p.vx += (dx * speed - p.vx) * blend;
  p.vz += (dz * speed - p.vz) * blend;
  const nx = Math.max(-half, Math.min(half, p.x + p.vx * dt));
  if (!blocked(solids, nx, p.z, p.y)) p.x = nx; else p.vx = 0;
  const nz = Math.max(-half, Math.min(half, p.z + p.vz * dt));
  if (!blocked(solids, p.x, nz, p.y)) p.z = nz; else p.vz = 0;

  const base = floor === null ? -1000 : floor;
  const g = groundAt(solids, p.x, p.z, p.y, base);
  if (input.jump && p.grounded) { p.vy = JUMP_SPEED; p.grounded = false; }
  if (p.grounded && p.y - g > 0.05) p.grounded = false;
  if (!p.grounded) {
    p.vy -= GRAVITY * dt;
    p.y += p.vy * dt;
    if (p.vy > 0) {
      for (const s of solids) {
        if (s.ramp !== undefined) continue;
        if (Math.abs(p.x - s.x) < s.w / 2 && Math.abs(p.z - s.z) < s.d / 2 && p.y + PLAYER_HEIGHT > s.y && p.y < s.y) { p.y = s.y - PLAYER_HEIGHT; p.vy = 0; }
      }
    }
    const g2 = groundAt(solids, p.x, p.z, p.y - p.vy * dt, base);
    if (p.y <= g2) { p.y = g2; p.vy = 0; p.grounded = true; }
  } else {
    p.y = g;
  }
  const actual = Math.hypot(p.vx, p.vz);
  p.moving = actual / SPEED;
  if (p.moving > 0.12 || !p.grounded) p.emote = undefined;
  if (actual > 0.1) {
    const d = Math.atan2(p.vx, p.vz) - p.heading;
    p.heading += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-TURN_LERP * dt));
  }
}
