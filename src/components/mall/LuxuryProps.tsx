import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export const CHAMPAGNE_GOLD = "#d4b06a";

export function Gold({ glow = 0 }: { glow?: number }) {
  return glow ? (
    <meshStandardMaterial color="#ffe2a8" emissive="#ffd180" emissiveIntensity={glow} toneMapped={false} />
  ) : (
    <meshStandardMaterial color={CHAMPAGNE_GOLD} metalness={0.98} roughness={0.2} />
  );
}

/** Monumental tiered crystal chandelier inspired by Parisian haute-boutique atriums. */
export function CrystalChandelier({ y = 16.5, scale = 1 }: { y?: number; scale?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const group = useRef<THREE.Group>(null);
  const crystals = useMemo(() => {
    const out: [number, number, number, number][] = [];
    let s = 21;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (const [rad, count] of [[1.4, 22], [2.6, 36], [3.9, 52], [5.2, 68], [6.5, 84]] as const) {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + r() * 0.04;
        const len = 1.1 + (7 - rad) * 0.55 + r() * 1.1;
        out.push([Math.cos(a) * rad, Math.sin(a) * rad, len, 0.045 + r() * 0.025]);
      }
    }
    return out;
  }, []);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    crystals.forEach(([x, z, len, w], i) => {
      o.position.set(x, -len / 2, z);
      o.scale.set(w / 0.05, len, w / 0.05);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [crystals]);

  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.025;
  });

  return (
    <group ref={group} position={[0, y, 0]} scale={scale}>
      <instancedMesh ref={mesh} args={[undefined, undefined, crystals.length]}>
        <cylinderGeometry args={[0.05, 0.008, 1, 6]} />
        <meshPhysicalMaterial color="#ffffff" emissive="#ffe5b8" emissiveIntensity={0.85} roughness={0.04} metalness={0.25} toneMapped={false} />
      </instancedMesh>
      {[1.4, 3.9, 6.5].map((r) => (
        <mesh key={r} rotation-x={Math.PI / 2}>
          <torusGeometry args={[r, 0.06, 10, 112]} />
          <Gold glow={1.8} />
        </mesh>
      ))}
      <mesh position-y={1.2}>
        <cylinderGeometry args={[0.14, 0.14, 2.4, 16]} />
        <Gold />
      </mesh>
    </group>
  );
}

/** Sculpted white-blossom bonsai tree in an obsidian lacquer and gold-rimmed planter. */
export function Bonsai({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const { trunk, branch, blossoms } = useMemo(() => {
    const c1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.32, 0.85, 0.12),
      new THREE.Vector3(-0.22, 1.65, 0.04), new THREE.Vector3(0.14, 2.35, -0.1),
    ]);
    const c2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.12, 1.05, 0.08), new THREE.Vector3(0.75, 1.45, -0.25), new THREE.Vector3(1.05, 1.75, -0.18),
    ]);
    const pts: [number, number, number, number][] = [];
    let s = 3;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 130; i++) {
      const a = r() * Math.PI * 2, d = 0.25 + r() * 1.65;
      pts.push([Math.cos(a) * d * 0.85, 1.95 + r() * 0.75 - d * 0.18, Math.sin(a) * d * 0.85, 0.1 + r() * 0.14]);
    }
    return {
      trunk: new THREE.TubeGeometry(c1, 24, 0.12, 10),
      branch: new THREE.TubeGeometry(c2, 14, 0.065, 8),
      blossoms: pts,
    };
  }, []);

  const mesh = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    blossoms.forEach(([x, y, z, sc], i) => {
      o.position.set(x, y, z);
      o.scale.setScalar(sc);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [blossoms]);

  return (
    <group position={position} scale={scale}>
      <mesh position-y={0.38} castShadow receiveShadow>
        <cylinderGeometry args={[0.82, 0.64, 0.76, 40]} />
        <meshPhysicalMaterial color="#0b0b0d" roughness={0.12} clearcoat={1} />
      </mesh>
      <mesh position-y={0.76} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.82, 0.024, 8, 48]} />
        <Gold />
      </mesh>
      <mesh geometry={trunk} position-y={0.65} castShadow><meshStandardMaterial color="#3c2b20" roughness={0.9} /></mesh>
      <mesh geometry={branch} position-y={0.65} castShadow><meshStandardMaterial color="#3c2b20" roughness={0.9} /></mesh>
      <instancedMesh ref={mesh} args={[undefined, undefined, blossoms.length]} position-y={0.65} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#f2eadf" emissive="#fff5e6" emissiveIntensity={0.08} roughness={0.75} flatShading />
      </instancedMesh>
    </group>
  );
}

/** Signature matte-obsidian and ivory MEMEX CORP boutique shopping bags on the central podium. */
export function BoutiqueBags({ position }: { position: [number, number, number] }) {
  const bags: [number, number, number, number][] = [
    [-1.7, 0, 0.55, 0.45], [-0.9, 0, -1.1, 1.2], [0.85, 0, -1.25, 2.0],
    [1.6, 0, 0.6, 2.65], [0.35, 0, 1.55, 0.85], [-1.3, 0, -0.35, 3.2],
  ];
  return (
    <group position={position}>
      {bags.map(([x, y, z, r], i) => (
        <group key={i} position={[x, y, z]} rotation-y={r}>
          <mesh position-y={0.25} castShadow>
            <boxGeometry args={[0.46, 0.5, 0.18]} />
            <meshPhysicalMaterial color={i % 3 === 2 ? "#ece5d8" : "#0b0b0d"} roughness={0.38} clearcoat={0.5} />
          </mesh>
          <mesh position={[0, 0.34, 0.092]}><planeGeometry args={[0.12, 0.12]} /><Gold /></mesh>
          <mesh position={[0, 0.5, 0]}><torusGeometry args={[0.09, 0.01, 6, 16, Math.PI]} /><Gold /></mesh>
        </group>
      ))}
    </group>
  );
}