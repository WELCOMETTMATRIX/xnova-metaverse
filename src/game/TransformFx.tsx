import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Player } from "./sim";
import { sfx } from "./sfx";

const DURATION = 1.1;
const SPARKS = 48;

/** One-shot holographic burst at the player's feet: light column, expanding rings and rising sparks. */
export default function TransformFx({ player, tint = "#5ec8ff" }: { player: Player; tint?: string | undefined }) {
  const root = useRef<THREE.Group>(null);
  const column = useRef<THREE.Mesh>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const sparks = useRef<THREE.Points>(null);
  const t = useRef(0);
  const color = useMemo(() => new THREE.Color(tint).lerp(new THREE.Color("#ffffff"), 0.25), [tint]);
  const seeds = useMemo(() => {
    const pos = new Float32Array(SPARKS * 3), vel: [number, number, number][] = [];
    for (let i = 0; i < SPARKS; i++) {
      const a = (i / SPARKS) * Math.PI * 2 + (i % 3) * 0.4, r = 0.25 + ((i * 37) % 10) / 25;
      pos.set([Math.cos(a) * r, 0.1 + ((i * 13) % 10) / 12, Math.sin(a) * r], i * 3);
      vel.push([Math.cos(a) * 0.9, 1.6 + ((i * 7) % 10) / 4, Math.sin(a) * 0.9]);
    }
    return { pos, vel, base: pos.slice() };
  }, []);
  useEffect(() => { sfx.transform(); }, []);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    t.current += dt;
    const k = Math.min(1, t.current / DURATION);
    const g = root.current; if (!g) return;
    g.visible = k < 1;
    g.position.set(player.x, player.y, player.z);
    const fade = 1 - k;
    if (column.current) {
      const m = column.current.material as THREE.MeshBasicMaterial;
      const swell = Math.sin(Math.min(1, k * 2.2) * Math.PI);
      column.current.scale.set(0.6 + swell * 0.6, 1 + k * 0.6, 0.6 + swell * 0.6);
      m.opacity = swell * 0.55;
    }
    for (const [ref, delay, size] of [[ringA, 0, 2.4], [ringB, 0.18, 3.4]] as const) {
      const r = ref.current; if (!r) continue;
      const kk = Math.max(0, Math.min(1, (k - delay) / (1 - delay)));
      r.scale.setScalar(0.2 + kk * size);
      (r.material as THREE.MeshBasicMaterial).opacity = (1 - kk) * 0.9 * (kk > 0 ? 1 : 0);
    }
    const p = sparks.current; if (!p) return;
    const attr = p.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < SPARKS; i++) {
      const v = seeds.vel[i]!, tt = t.current;
      attr.setXYZ(i, (seeds.base[i * 3] ?? 0) + v[0] * tt, (seeds.base[i * 3 + 1] ?? 0) + v[1] * tt - 1.2 * tt * tt, (seeds.base[i * 3 + 2] ?? 0) + v[2] * tt);
    }
    attr.needsUpdate = true;
    (p.material as THREE.PointsMaterial).opacity = fade;
  });

  return (
    <group ref={root}>
      <mesh ref={column} position={[0, 1.4, 0]}>
        <cylinderGeometry args={[0.55, 0.75, 2.8, 32, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      {[ringA, ringB].map((r, i) => (
        <mesh key={i} ref={r} rotation-x={-Math.PI / 2} position={[0, 0.04 + i * 0.01, 0]}>
          <ringGeometry args={[0.42, 0.5, 64]} />
          <meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      ))}
      <points ref={sparks} frustumCulled={false}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[seeds.pos, 3]} /></bufferGeometry>
        <pointsMaterial color={color} size={0.09} transparent opacity={1} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
    </group>
  );
}
