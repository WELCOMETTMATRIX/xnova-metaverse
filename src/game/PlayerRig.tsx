import { useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { input, readMove } from "./input";
import { stepPlayer, type Player, type Solid } from "./sim";

/** The single per-frame stepper: input → physics → gameplay → camera. */
export default function PlayerRig({ player, getSolids, half, floor, onStep }: { player: Player; getSolids: () => Solid[]; half: number; floor: number | null; onStep?: (dt: number) => void }) {
  const { camera } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  const want = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const m = readMove();
    stepPlayer(player, m, input.yaw, dt, getSolids(), half, floor);
    onStep?.(dt);
    if (input.first) {
      camera.position.set(player.x, player.y + 1.6, player.z);
      target.set(player.x - Math.sin(input.yaw) * 10, player.y + 1.6 - Math.sin(input.pitch - 0.28) * 10, player.z - Math.cos(input.yaw) * 10);
      camera.lookAt(target);
      return;
    }
    const d = input.dist;
    want.set(player.x + Math.sin(input.yaw) * Math.cos(input.pitch) * d, player.y + 1.4 + Math.sin(input.pitch) * d, player.z + Math.cos(input.yaw) * Math.cos(input.pitch) * d);
    camera.position.lerp(want, 1 - Math.exp(-10 * dt));
    target.set(player.x, player.y + 1.35, player.z);
    camera.lookAt(target);
  }, -2);
  return null;
}
