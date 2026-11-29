import { useMemo, useState } from "react";
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { formatPrice } from "@/lib/cart";
import type { Product } from "@/lib/product-types";
import type { Slot } from "./layout";
import { Gold } from "./LuxuryProps";
import { marbleTexture, plaqueTexture } from "./textures";
import { useUI } from "./state";

function PlinthDisplay({ product, slot, tex, plaque }: { product: Product; slot: Slot; tex: THREE.Texture; plaque: THREE.Texture }) {
  const [hovered, setHovered] = useState(false);
  const near = useUI((s) => s.nearest === product.id);
  const active = near || hovered;
  const nero = useMemo(() => marbleTexture("#0b0b0d", "#e3d9c5", null, [1, 1], 41), []);
  const carrara = useMemo(() => marbleTexture("#ece6dc", "#8e8476", null, [1, 1], 43), []);

  return (
    <group
      position={[slot.x, 0, slot.z]}
      rotation-y={slot.rotY}
      onClick={(e) => { e.stopPropagation(); useUI.getState().open(product.id); }}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = "auto"; }}
    >
      {/* Stepped Nero Marquina plinth base with recessed gold floor reveal */}
      <mesh position-y={0.08} castShadow receiveShadow>
        <boxGeometry args={[1.48, 0.16, 1.48]} />
        <meshPhysicalMaterial map={nero} roughness={0.14} clearcoat={0.95} />
      </mesh>
      <mesh position-y={0.175}>
        <boxGeometry args={[1.52, 0.025, 1.52]} />
        <Gold glow={active ? 3.2 : 1.4} />
      </mesh>
      {/* Sculpted Nero Marquina monolith body */}
      <mesh position-y={0.62} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.88, 1.18]} />
        <meshPhysicalMaterial map={nero} roughness={0.16} clearcoat={0.9} />
      </mesh>
      {/* Luminous Carrara white marble tabletop cap with brushed-gold collar */}
      <mesh position-y={1.1} castShadow receiveShadow>
        <boxGeometry args={[1.28, 0.08, 1.28]} />
        <meshPhysicalMaterial map={carrara} roughness={0.14} clearcoat={0.95} />
      </mesh>
      <mesh position-y={1.145}>
        <boxGeometry args={[1.3, 0.02, 1.3]} />
        <Gold />
      </mesh>

      {/* Twin slender brass stanchions supporting the museum showcase frame */}
      {[-0.42, 0.42].map((sx) => (
        <mesh key={sx} position={[sx, 1.32, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.36, 12]} />
          <Gold />
        </mesh>
      ))}

      {/* Brushed-gold museum frame holding high-res product presentation on front & back */}
      <group position-y={2.4}>
        <mesh castShadow>
          <boxGeometry args={[1.96, 1.96, 0.11]} />
          <Gold glow={active ? 0.85 : 0} />
        </mesh>
        <mesh>
          <boxGeometry args={[1.84, 1.84, 0.125]} />
          <meshStandardMaterial color="#0c0b0d" roughness={0.85} />
        </mesh>
        <mesh position-z={0.068}>
          <planeGeometry args={[1.68, 1.68]} />
          <meshBasicMaterial map={tex} />
        </mesh>
        <mesh position-z={-0.068} rotation-y={Math.PI}>
          <planeGeometry args={[1.68, 1.68]} />
          <meshBasicMaterial map={tex} />
        </mesh>
      </group>

      {/* Angled museum brass nameplate with product title and live price */}
      <group position={[0, 1.18, 0.52]} rotation-x={-0.55}>
        <mesh><boxGeometry args={[0.96, 0.26, 0.02]} /><Gold /></mesh>
        <mesh position-z={0.013}><planeGeometry args={[0.92, 0.23]} /><meshBasicMaterial map={plaque} /></mesh>
      </group>
    </group>
  );
}

function WallDisplay({ product, slot, tex, plaque }: { product: Product; slot: Slot; tex: THREE.Texture; plaque: THREE.Texture }) {
  const [hovered, setHovered] = useState(false);
  const near = useUI((s) => s.nearest === product.id);
  const active = near || hovered;

  return (
    <group
      position={[slot.x, 0, slot.z]}
      rotation-y={slot.rotY}
      onClick={(e) => { e.stopPropagation(); useUI.getState().open(product.id); }}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = "auto"; }}
    >
      {/* Deep stepped brushed-gold gallery frame */}
      <group position={[0, 2.75, 0.08]}>
        <mesh castShadow>
          <boxGeometry args={[2.56, 2.56, 0.12]} />
          <Gold glow={active ? 0.9 : 0} />
        </mesh>
        <mesh position-z={0.02}>
          <boxGeometry args={[2.38, 2.38, 0.11]} />
          <meshStandardMaterial color="#0b0a0c" roughness={0.85} />
        </mesh>
        <mesh position-z={0.08}>
          <planeGeometry args={[2.12, 2.12]} />
          <meshBasicMaterial map={tex} />
        </mesh>
      </group>

      {/* Overhead architectural brass picture light */}
      <group position={[0, 4.35, 0.42]}>
        <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.04, 0.04, 1.35, 16]} /><Gold /></mesh>
        <mesh position-y={-0.035}><boxGeometry args={[1.25, 0.025, 0.05]} /><Gold glow={active ? 3.5 : 2.1} /></mesh>
        {[-0.45, 0.45].map((ax) => (
          <mesh key={ax} position={[ax, 0, -0.2]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.015, 0.015, 0.42, 8]} /><Gold /></mesh>
        ))}
      </group>

      {/* Engraved brass museum plaque mounted below the framed edition */}
      <group position={[0, 1.05, 0.06]}>
        <mesh><boxGeometry args={[1.24, 0.34, 0.03]} /><Gold /></mesh>
        <mesh position-z={0.018}><planeGeometry args={[1.18, 0.295]} /><meshBasicMaterial map={plaque} /></mesh>
      </group>
    </group>
  );
}

function Display({ product, slot }: { product: Product; slot: Slot }) {
  const src = product.images[0]?.src ?? "";
  const tex = useLoader(THREE.TextureLoader, src);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const plaque = useMemo(() => plaqueTexture(product.title, formatPrice(product.minPrice)), [product.title, product.minPrice]);
  return slot.kind === "wall" ? (
    <WallDisplay product={product} slot={slot} tex={tex} plaque={plaque} />
  ) : (
    <PlinthDisplay product={product} slot={slot} tex={tex} plaque={plaque} />
  );
}

export function Products({ products, slots }: { products: Product[]; slots: Slot[] }) {
  return (
    <>
      {products.map((p, i) => {
        const slot = slots[i];
        return slot && p.images[0] ? <Display key={p.id} product={p} slot={slot} /> : null;
      })}
    </>
  );
}
