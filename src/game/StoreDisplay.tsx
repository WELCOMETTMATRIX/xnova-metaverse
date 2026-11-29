import { useEffect, useState } from "react";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { STORE_URL, type StoreProduct } from "./printify";

const loader = new THREE.TextureLoader();
loader.setCrossOrigin("anonymous");
const cache = new Map<string, Promise<THREE.Texture>>();
function loadTexture(url: string) {
  let p = cache.get(url);
  if (!p) {
    p = loader.loadAsync(url).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

function ProductBoard({ p }: { p: StoreProduct }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { let live = true; loadTexture(p.image).then((t) => { if (live) setTex(t); }, () => { if (live) setFailed(true); }); return () => { live = false; }; }, [p.image]);
  const open = (e: { stopPropagation: () => void }) => { e.stopPropagation(); window.open(p.url, "_blank", "noopener,noreferrer"); };
  return (
    <group>
      <mesh position-y={0.6}><cylinderGeometry args={[0.06, 0.08, 1.2, 10]} /><meshStandardMaterial color="#2b2a30" metalness={0.6} roughness={0.35} /></mesh>
      <mesh position-y={2.25} onClick={open} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }}>
        <boxGeometry args={[2.2, 2.2, 0.08]} /><meshStandardMaterial color="#d6b875" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.25, 0.045]} onClick={open}>
        <planeGeometry args={[2, 2]} />
        {tex ? <meshBasicMaterial map={tex} toneMapped={false} /> : <meshStandardMaterial color="#ececec" />}
      </mesh>
      {!tex && <Text position={[0, 2.25, 0.06]} fontSize={0.14} maxWidth={1.8} color="#333" textAlign="center">{failed ? "Photo unavailable" : "Loading…"}</Text>}
      <mesh position={[0, 0.98, 0.1]}><boxGeometry args={[2.2, 0.5, 0.06]} /><meshStandardMaterial color="#15151a" /></mesh>
      <Text position={[0, 1.08, 0.14]} fontSize={0.12} maxWidth={2} color="#ffffff" textAlign="center" anchorY="middle">{p.title.length > 44 ? `${p.title.slice(0, 42)}…` : p.title}</Text>
      {p.price && <Text position={[0, 0.86, 0.14]} fontSize={0.13} color="#e7c46d" anchorY="middle">{`${p.price} · tap to shop`}</Text>}
    </group>
  );
}

/** Memexcorp store arc on the south side of the plaza; products come from the storefront and open in an app tab. */
export default function StoreDisplay({ products }: { products: StoreProduct[] }) {
  if (!products.length) return null;
  const n = products.length;
  return (
    <group>
      {products.map((p, i) => {
        const a = ((i / Math.max(n - 1, 1)) - 0.5) * Math.min(1.25, n * 0.16);
        return <group key={p.id} position={[Math.sin(a) * 21, 0, Math.cos(a) * 21]} rotation-y={Math.PI + a}><ProductBoard p={p} /></group>;
      })}
      <Text position={[0, 4.2, 21.5]} rotation-y={Math.PI} fontSize={0.55} color="#e7d5a5" onClick={() => window.open(STORE_URL, "_blank", "noopener,noreferrer")}>MEMEXCORP · STORE</Text>
    </group>
  );
}
