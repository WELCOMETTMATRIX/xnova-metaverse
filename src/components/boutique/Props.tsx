import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GarmentKind, Product } from "@/lib/boutique-types";
import { useBoutique } from "@/lib/boutique-store";
import { interactables } from "./world";
import { marble } from "./textures";
import { useImageTexture } from "./useImageTexture";

export const GOLD = "#d4b06a";

export function Gold({ glow = 0 }: { glow?: number }) {
  return glow ? (
    <meshStandardMaterial color="#ffd89a" emissive="#ffcf80" emissiveIntensity={glow} toneMapped={false} />
  ) : (
    <meshStandardMaterial color={GOLD} metalness={1} roughness={0.22} />
  );
}

function useInteractive(ref: React.RefObject<THREE.Object3D | null>) {
  useEffect(() => {
    const o = ref.current;
    if (!o) return;
    interactables.push(o);
    return () => {
      const i = interactables.indexOf(o);
      if (i >= 0) interactables.splice(i, 1);
    };
  }, [ref]);
}

type P = [number, number][];
const OUTLINES: Record<Exclude<GarmentKind, "bag">, P> = {
  coat: [[0.08, 0], [0.24, -0.04], [0.31, -0.2], [0.33, -0.85], [0.25, -0.85], [0.22, -0.32], [0.29, -1.2], [0, -1.22]],
  jacket: [[0.08, 0], [0.24, -0.04], [0.31, -0.2], [0.33, -0.7], [0.25, -0.7], [0.22, -0.32], [0.24, -0.72], [0, -0.74]],
  shirt: [[0.07, 0], [0.22, -0.04], [0.29, -0.18], [0.31, -0.66], [0.24, -0.66], [0.2, -0.3], [0.21, -0.74], [0, -0.78]],
  tee: [[0.08, 0], [0.22, -0.04], [0.33, -0.16], [0.29, -0.28], [0.21, -0.24], [0.21, -0.66], [0, -0.67]],
  dress: [[0.06, 0], [0.13, -0.02], [0.15, -0.3], [0.13, -0.42], [0.3, -1.15], [0, -1.18]],
  pants: [[0.2, 0], [0.22, -0.3], [0.2, -1.0], [0.06, -1.0], [0.02, -0.36], [0, -0.34]],
};

const geoCache = new Map<string, THREE.BufferGeometry>();
function garmentGeometry(kind: Exclude<GarmentKind, "bag">) {
  const hit = geoCache.get(kind);
  if (hit) return hit;
  const right = OUTLINES[kind];
  const left = [...right].reverse().map(([x, y]) => [-x, y] as [number, number]);
  const s = new THREE.Shape();
  const all = [...right, ...left.slice(1)];
  all.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  if (kind !== "pants") s.quadraticCurveTo(0, -0.07, right[0]![0], right[0]![1]);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -0.025);
  g.computeVertexNormals();
  geoCache.set(kind, g);
  return g;
}

function fabric(color: string) {
  const c = new THREE.Color(color);
  const dark = c.getHSL({ h: 0, s: 0, l: 0 }).l < 0.15;
  return { color, roughness: dark ? 0.32 : 0.75, clearcoat: dark ? 0.6 : 0, sheen: dark ? 0 : 0.6, sheenColor: "#ffffff" };
}

function Decal({ url, y, size }: { url: string | undefined; y: number; size: number }) {
  const t = useImageTexture(url);
  if (!t) return null;
  return (
    <mesh position={[0, y, 0.062]}>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial map={t} transparent roughness={0.6} />
    </mesh>
  );
}

export function Garment({ product, position, rotationY = 0 }: { product: Product; position: [number, number, number]; rotationY?: number }) {
  const ref = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  useInteractive(ref);
  const selected = useBoutique((s) => s.selectedId === product.id);
  useFrame((_, dt) => {
    if (!spin.current) return;
    const target = selected ? spin.current.rotation.y + dt * 0.6 : Math.round(spin.current.rotation.y / (Math.PI * 2)) * Math.PI * 2;
    spin.current.rotation.y = selected ? target : THREE.MathUtils.damp(spin.current.rotation.y, target, 4, dt);
  });
  const f = fabric(product.color);
  return (
    <group ref={ref} position={position} rotation-y={rotationY} userData={{ productId: product.id, focusY: product.kind === "bag" ? 0.15 : -0.45, focusDist: 1.6 }}>
      <group ref={spin}>
        {product.kind === "bag" ? (
          <Bag color={product.color} image={product.image} />
        ) : (
          <>
            <mesh position={[0, 0.07, 0]}>
              <torusGeometry args={[0.2, 0.008, 6, 24, Math.PI]} />
              <Gold />
            </mesh>
            <mesh position={[0, 0.06, 0]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.008, 0.008, 0.4, 6]} />
              <Gold />
            </mesh>
            <mesh geometry={garmentGeometry(product.kind)} castShadow>
              <meshPhysicalMaterial {...f} />
            </mesh>
            {product.image && <Decal url={product.image} y={-0.36} size={0.3} />}
          </>
        )}
      </group>
    </group>
  );
}

function Bag({ color, image }: { color: string; image: string | undefined }) {
  return (
    <group>
      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[0.38, 0.3, 0.15]} />
        <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.8} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <torusGeometry args={[0.1, 0.012, 8, 24, Math.PI]} />
        <meshPhysicalMaterial color={color} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.2, 0.078]}>
        <boxGeometry args={[0.06, 0.04, 0.01]} />
        <Gold />
      </mesh>
      {image && <Decal url={image} y={0.15} size={0.24} />}
    </group>
  );
}

export function Pedestal({ radius = 0.9, height = 0.35 }: { radius?: number; height?: number }) {
  const m = useMemo(() => marble("black", 1), []);
  return (
    <group>
      <mesh position={[0, height / 2, 0]} receiveShadow>
        <cylinderGeometry args={[radius, radius * 1.03, height, 48]} />
        <meshPhysicalMaterial map={m} roughness={0.12} clearcoat={1} />
      </mesh>
      <mesh position={[0, height, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[radius, 0.012, 8, 64]} />
        <Gold glow={3} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[radius + 0.08, 0.02, 8, 64]} />
        <Gold glow={4} />
      </mesh>
    </group>
  );
}

const coatProfile = [
  [0.05, 1.62], [0.2, 1.57], [0.215, 1.42], [0.175, 1.18], [0.19, 1.0], [0.25, 0.62], [0.285, 0.28],
].map(([x, y]) => new THREE.Vector2(x, y));
// Fashion-mannequin silhouette: neck, shoulders, chest, narrow waist, hips (realistic 1.85 m proportions).
const torsoProfile = [
  [0.001, 1.74], [0.05, 1.735], [0.06, 1.69], [0.16, 1.64], [0.185, 1.58], [0.175, 1.48], [0.165, 1.4],
  [0.135, 1.27], [0.128, 1.2], [0.15, 1.1], [0.175, 1.0], [0.168, 0.94], [0.12, 0.9], [0.001, 0.88],
].map(([x, y]) => new THREE.Vector2(x, y));
const legProfile = [[0.001, 0.0], [0.035, 0.02], [0.04, 0.12], [0.05, 0.3], [0.042, 0.45], [0.05, 0.5], [0.07, 0.72], [0.085, 0.86], [0.06, 0.92], [0.001, 0.93]].map(([x, y]) => new THREE.Vector2(x, y));
const armProfile = [[0.001, 0.0], [0.025, 0.02], [0.03, 0.12], [0.036, 0.28], [0.032, 0.33], [0.045, 0.48], [0.055, 0.6], [0.045, 0.64], [0.001, 0.65]].map(([x, y]) => new THREE.Vector2(x, y));

export function Mannequin({ product, position, rotationY = 0, skin = "black", base = true }: { product: Product; position: [number, number, number]; rotationY?: number; skin?: "black" | "white"; base?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useInteractive(ref);
  // Lacquered gloss (black) or satin gesso (white) like high-end display forms.
  const body = skin === "black"
    ? { color: "#08080a", roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.4 }
    : { color: "#efe9df", roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: "#ffffff" };
  const f = fabric(product.color);
  const coat = useMemo(() => new THREE.LatheGeometry(coatProfile, 64), []);
  const torso = useMemo(() => new THREE.LatheGeometry(torsoProfile, 64), []);
  const leg = useMemo(() => new THREE.LatheGeometry(legProfile, 32), []);
  const arm = useMemo(() => new THREE.LatheGeometry(armProfile, 32), []);
  const coated = product.kind === "coat";
  return (
    <group ref={ref} position={position} rotation-y={rotationY} userData={{ productId: product.id, focusY: 1.35, focusDist: 2.6 }}>
      {base && <Pedestal />}
      <group position={[0, base ? 0.35 : 0, 0]}>
        {/* legs with a relaxed contrapposto stance */}
        {[[-0.085, 0.04], [0.085, -0.06]].map(([x, r]) => (
          <mesh key={String(x)} geometry={leg} position={[x!, 0.02, 0]} rotation-z={r!} scale={[1, 0.97, 0.92]} castShadow>
            <meshPhysicalMaterial {...(coated ? f : body)} />
          </mesh>
        ))}
        {[-0.09, 0.09].map((x) => (
          <mesh key={`b${x}`} position={[x, 0.045, 0.05]} castShadow>
            <capsuleGeometry args={[0.04, 0.14, 6, 16]} />
            <meshPhysicalMaterial color="#0b0b0c" roughness={0.12} clearcoat={1} />
          </mesh>
        ))}
        <mesh geometry={torso} scale={[1, 1, 0.72]} castShadow>
          <meshPhysicalMaterial {...body} />
        </mesh>
        <mesh geometry={coat} scale={[1, 1, 0.78]} castShadow>
          <meshPhysicalMaterial {...f} side={THREE.DoubleSide} />
        </mesh>
        {/* shoulders + arms hanging naturally, hands slightly forward */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.2, 1.6, 0]} rotation-z={s * 0.09} rotation-x={0.06}>
            <mesh castShadow><sphereGeometry args={[0.062, 24, 16]} /><meshPhysicalMaterial {...f} /></mesh>
            <mesh geometry={arm} rotation-x={Math.PI} castShadow><meshPhysicalMaterial {...f} /></mesh>
            <mesh position={[0, -0.7, 0.015]} scale={[0.55, 1, 0.3]} castShadow>
              <capsuleGeometry args={[0.05, 0.08, 6, 16]} />
              <meshPhysicalMaterial {...body} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.79, 0]} castShadow>
          <cylinderGeometry args={[0.048, 0.056, 0.13, 24]} />
          <meshPhysicalMaterial {...body} />
        </mesh>
        {/* faceless sculpted head: egg skull, jaw, brow and nose ridge */}
        <group position={[0, 1.95, 0]} rotation-x={-0.08}>
          <mesh scale={[0.92, 1.18, 1.02]} castShadow><sphereGeometry args={[0.1, 48, 32]} /><meshPhysicalMaterial {...body} /></mesh>
          <mesh position={[0, -0.07, 0.035]} scale={[0.7, 0.55, 0.75]}><sphereGeometry args={[0.09, 32, 20]} /><meshPhysicalMaterial {...body} /></mesh>
          <mesh position={[0, 0.0, 0.094]} scale={[0.22, 0.6, 0.35]}><sphereGeometry args={[0.06, 20, 14]} /><meshPhysicalMaterial {...body} /></mesh>
        </group>
      </group>
    </group>
  );
}

export function Rack({ items, position, rotationY = 0 }: { items: Product[]; position: [number, number, number]; rotationY?: number }) {
  const n = Math.max(items.length, 1);
  return (
    <group position={position} rotation-y={rotationY}>
      {[-2.7, 2.7].map((x) => (
        <mesh key={x} position={[x, 0.95, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 1.9, 10]} />
          <Gold />
        </mesh>
      ))}
      <mesh position={[0, 1.88, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.02, 0.02, 5.4, 10]} />
        <Gold />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[5.6, 0.08, 0.5]} />
        <meshPhysicalMaterial color="#0a0a0b" roughness={0.15} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.09, 0.26]}>
        <boxGeometry args={[5.6, 0.015, 0.015]} />
        <Gold glow={4} />
      </mesh>
      {items.map((p, i) => (
        <Garment key={p.id} product={p} position={[-2.25 + (4.5 * (i + 0.5)) / n, 1.8, 0]} />
      ))}
    </group>
  );
}

export function DisplayTable({ items, position, rotationY = 0 }: { items: Product[]; position: [number, number, number]; rotationY?: number }) {
  const m = useMemo(() => marble("white", 1), []);
  const n = Math.max(items.length, 1);
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 0.9, 1.1]} />
        <meshPhysicalMaterial map={m} roughness={0.15} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.905, 0.555]}>
        <boxGeometry args={[4.4, 0.02, 0.02]} />
        <Gold glow={3} />
      </mesh>
      {items.map((p, i) => (
        <Garment key={p.id} product={p} position={[-2 + (4 * (i + 0.5)) / n, 0.91, 0]} />
      ))}
    </group>
  );
}

export function Bonsai({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const { trunk, blossoms } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.3, 0.8, 0.1), new THREE.Vector3(-0.2, 1.5, 0), new THREE.Vector3(0.1, 2.2, -0.1)]);
    const pts: [number, number, number, number][] = [];
    let s = 3;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 120; i++) {
      const a = r() * Math.PI * 2, d = 0.3 + r() * 1.6;
      pts.push([Math.cos(a) * d * 0.8, 1.9 + r() * 0.7 - d * 0.2, Math.sin(a) * d * 0.8, 0.1 + r() * 0.14]);
    }
    return { trunk: new THREE.TubeGeometry(curve, 24, 0.12, 8), blossoms: pts };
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
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.75, 0.6, 0.7, 40]} />
        <meshPhysicalMaterial color="#0a0a0b" roughness={0.1} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.7, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.75, 0.02, 8, 48]} />
        <Gold />
      </mesh>
      <mesh geometry={trunk} position={[0, 0.6, 0]}>
        <meshStandardMaterial color="#3b2a1e" roughness={0.9} />
      </mesh>
      <instancedMesh ref={mesh} args={[undefined, undefined, blossoms.length]} position={[0, 0.6, 0]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#efe6dc" emissive="#fff4e6" emissiveIntensity={0.05} roughness={0.8} flatShading />
      </instancedMesh>
    </group>
  );
}

export function Chandelier() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const crystals = useMemo(() => {
    const out: [number, number, number, number][] = [];
    let s = 21;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (const [rad, count] of [[1, 18], [1.8, 30], [2.6, 44], [3.4, 56], [4.2, 64]] as const) {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + r() * 0.05;
        out.push([Math.cos(a) * rad, Math.sin(a) * rad, 0.6 + (5 - rad) * 0.45 + r() * 0.9, 0.03 + r() * 0.02]);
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
      o.scale.set(w / 0.04, len, w / 0.04);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [crystals]);
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.03;
  });
  return (
    <group ref={g} position={[0, 13.6, 0]}>
      <instancedMesh ref={mesh} args={[undefined, undefined, crystals.length]}>
        <cylinderGeometry args={[0.04, 0.005, 1, 6]} />
        <meshPhysicalMaterial color="#ffffff" emissive="#ffe3b0" emissiveIntensity={0.7} roughness={0.02} metalness={0.2} toneMapped={false} />
      </instancedMesh>
      {[1, 2.6, 4.2].map((r) => (
        <mesh key={r} rotation-x={Math.PI / 2}>
          <torusGeometry args={[r, 0.04, 8, 96]} />
          <Gold glow={2} />
        </mesh>
      ))}
    </group>
  );
}

export function ShoppingBags({ position }: { position: [number, number, number] }) {
  const bags = [[-1.4, 0, 0.4, 0.4], [-0.7, 0, -0.9, 1.2], [0.6, 0, -1.1, 2], [1.3, 0, 0.5, 2.6], [0.2, 0, 1.3, 0.9], [-1.1, 0, -0.2, 3.3]];
  return (
    <group position={position}>
      {bags.map(([x, y, z, r], i) => (
        <group key={i} position={[x!, y!, z!]} rotation-y={r}>
          <mesh position={[0, 0.22, 0]}>
            <boxGeometry args={[0.42, 0.44, 0.16]} />
            <meshPhysicalMaterial color={i % 3 === 2 ? "#efe9dd" : "#0b0b0d"} roughness={0.4} clearcoat={0.5} />
          </mesh>
          <mesh position={[0, 0.3, 0.082]}>
            <planeGeometry args={[0.1, 0.1]} />
            <Gold />
          </mesh>
        </group>
      ))}
    </group>
  );
}
