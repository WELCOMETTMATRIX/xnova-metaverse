import { useMemo } from "react";
import { MeshReflectorMaterial } from "@react-three/drei";
import * as THREE from "three";
import { Gold } from "./Props";
import { logoTexture, marble, screenTexture, signTexture, skylineTexture } from "./textures";

const OPEN = 0.66;
const WALL_SEGMENTS: [number, number][] = [
  [OPEN, Math.PI / 2 - OPEN],
  [Math.PI / 2 + OPEN, (3 * Math.PI) / 2 - OPEN],
  [(3 * Math.PI) / 2 + OPEN, Math.PI * 2 - OPEN],
];

function DarkMarble({ repeat = 1, rough = 0.18 }: { repeat?: number; rough?: number }) {
  const m = useMemo(() => marble("black", repeat), [repeat]);
  return <meshPhysicalMaterial map={m} roughness={rough} clearcoat={0.8} side={THREE.BackSide} />;
}

export function Floor() {
  const m = useMemo(() => marble("black", 10), []);
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[80, 80]} />
      <MeshReflectorMaterial
        map={m}
        blur={[300, 80]}
        resolution={512}
        mixBlur={1}
        mixStrength={6}
        mirror={0.6}
        roughness={0.35}
        depthScale={0.6}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.3}
        color="#ffffff"
        metalness={0.4}
      />
    </mesh>
  );
}

export function Atrium() {
  const logo = logoTexture();
  const sign = signTexture();
  return (
    <group>
      {WALL_SEGMENTS.map(([a, b]) => (
        <mesh key={a} position={[0, 2.75, 0]}>
          <cylinderGeometry args={[13, 13, 5.5, 64, 1, true, a, b - a]} />
          <DarkMarble repeat={2} />
        </mesh>
      ))}
      {/* upper drum */}
      <mesh position={[0, 10, 0]}>
        <cylinderGeometry args={[13, 13, 9, 96, 1, true]} />
        <DarkMarble repeat={3} />
      </mesh>
      {/* opening lintels with gold LED */}
      {[0, Math.PI / 2, (3 * Math.PI) / 2].map((t) => (
        <mesh key={t} position={[Math.sin(t) * 12.9, 5.4, Math.cos(t) * 12.9]} rotation-y={t}>
          <boxGeometry args={[16, 0.05, 0.05]} />
          <Gold glow={4} />
        </mesh>
      ))}
      {/* mezzanine */}
      <mesh position={[0, 5.9, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[10, 13, 96, 1]} />
        <meshPhysicalMaterial color="#0c0c0e" roughness={0.2} clearcoat={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 5.75, 0]}>
        <cylinderGeometry args={[10, 10, 0.3, 96, 1, true]} />
        <meshPhysicalMaterial color="#0a0a0b" roughness={0.15} clearcoat={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 5.6, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[10, 0.03, 8, 160]} />
        <Gold glow={6} />
      </mesh>
      <mesh position={[0, 6.5, 0]}>
        <cylinderGeometry args={[10, 10, 1.1, 96, 1, true]} />
        <meshPhysicalMaterial color="#9fb3c8" transparent opacity={0.18} roughness={0} metalness={0.2} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 7.05, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[10, 0.025, 8, 160]} />
        <Gold />
      </mesh>
      {/* ceiling */}
      <mesh position={[0, 14.5, 0]} rotation-x={Math.PI / 2}>
        <circleGeometry args={[13, 96]} />
        <meshStandardMaterial color="#0a0a0c" roughness={0.4} />
      </mesh>
      {[12.5, 9, 5].map((r, i) => (
        <mesh key={r} position={[0, 14.45 - i * 0.02, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[r, 0.06, 8, 160]} />
          <Gold glow={5} />
        </mesh>
      ))}
      {/* logo wall */}
      <group position={[0, 0, -12.2]}>
        <mesh position={[0, 4.5, 0]}>
          <boxGeometry args={[6, 9, 0.6]} />
          <meshPhysicalMaterial map={marble("black", 1)} roughness={0.15} clearcoat={1} />
        </mesh>
        {[-3, 3].map((x) => (
          <mesh key={x} position={[x, 4.5, 0.32]}>
            <boxGeometry args={[0.04, 9, 0.04]} />
            <Gold glow={3} />
          </mesh>
        ))}
        <mesh position={[0, 4.2, 0.31]}>
          <planeGeometry args={[4, 4]} />
          <meshBasicMaterial map={logo} transparent toneMapped={false} color="#ffe2a8" />
        </mesh>
      </group>
      {/* collections sign */}
      <mesh position={[-9.6, 3.3, -8.5]} rotation-y={Math.PI / 4 + 0.05}>
        <planeGeometry args={[1.6, 3.2]} />
        <meshBasicMaterial map={sign} />
      </mesh>
      {/* curved screens */}
      {([[Math.PI * 0.78, "b"], [Math.PI * 1.22, "a"]] as const).map(([t, v]) => (
        <mesh key={t} position={[0, 10.2, 0]}>
          <cylinderGeometry args={[12.7, 12.7, 4.6, 48, 1, true, t - 0.5, 1.0]} />
          <meshBasicMaterial map={screenTexture(v)} side={THREE.BackSide} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** A wing: walls on three sides, open toward the atrium. axis gives direction away from center. */
export function Wing({ dir }: { dir: "men" | "women" | "accessories" }) {
  const sky = skylineTexture();
  const rot = dir === "men" ? Math.PI / 2 : dir === "women" ? -Math.PI / 2 : Math.PI;
  // Build in local space: wing extends along -z from z=-10 to z=-35, width 16
  return (
    <group rotation-y={rot + Math.PI}>
      {[-8, 8].map((x) => (
        <mesh key={x} position={[x, 2.75, 22.5]} rotation-y={x < 0 ? Math.PI / 2 : -Math.PI / 2}>
          <planeGeometry args={[25, 5.5]} />
          <meshPhysicalMaterial map={marble("black", 2)} roughness={0.18} clearcoat={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 2.75, 35]} rotation-y={Math.PI}>
        <planeGeometry args={[16, 5.5]} />
        <meshStandardMaterial color="#09090a" />
      </mesh>
      {/* panoramic window */}
      <mesh position={[0, 2.8, 34.9]} rotation-y={Math.PI}>
        <planeGeometry args={[12, 4]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
      {[-6, -2, 2, 6].map((x) => (
        <mesh key={x} position={[x, 2.8, 34.85]}>
          <boxGeometry args={[0.08, 4, 0.08]} />
          <Gold />
        </mesh>
      ))}
      <mesh position={[0, 5.5, 22.5]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[16, 25]} />
        <meshStandardMaterial color="#0b0b0d" roughness={0.5} />
      </mesh>
      {[-7.9, 7.9].map((x) => (
        <mesh key={`l${x}`} position={[x, 5.3, 22.5]}>
          <boxGeometry args={[0.05, 0.05, 25]} />
          <Gold glow={4} />
        </mesh>
      ))}
      {[14, 22, 30].map((z) => (
        <mesh key={z} position={[0, 5.45, z]}>
          <boxGeometry args={[10, 0.04, 0.12]} />
          <meshStandardMaterial color="#fff1d6" emissive="#ffe8c0" emissiveIntensity={3} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
