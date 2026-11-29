import { useMemo } from "react";
import { MeshReflectorMaterial } from "@react-three/drei";
import * as THREE from "three";
import { ATRIUM_R, PODIUM_R, STORE } from "./layout";
import { BoutiqueBags, Bonsai, CrystalChandelier, Gold } from "./LuxuryProps";
import {
  editorialBannerTexture,
  galleryTitleTexture,
  marbleBumpTexture,
  marbleTexture,
  skylineTexture,
  windowsTexture,
} from "./textures";

/** Continuous mirror-polished Nero Marquina reflective marble floor spanning Atrium + Flagship Gallery. */
export function ReflectiveFloor() {
  const map = useMemo(() => marbleTexture("#0b0b0d", "#e4dccb", "#c9a45c", [18, 22], 7), []);
  const bump = useMemo(() => marbleBumpTexture([18, 22], 7), []);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, -28]} receiveShadow>
      <planeGeometry args={[140, 180]} />
      <MeshReflectorMaterial
        map={map}
        bumpMap={bump}
        bumpScale={0.012}
        blur={[320, 90]}
        resolution={512}
        mixBlur={0.9}
        mixStrength={4.2}
        mirror={0.52}
        roughness={0.28}
        metalness={0.35}
        depthScale={0.45}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.3}
        color="#ffffff"
      />
    </mesh>
  );
}

export function City() {
  const tex = useMemo(() => windowsTexture(), []);
  const towers = useMemo(() => {
    const out: { x: number; z: number; w: number; h: number }[] = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 64; i++) {
      const a = rnd() * Math.PI * 2, r = 128 + rnd() * 155;
      out.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, w: 12 + rnd() * 18, h: 45 + rnd() * 150 });
    }
    return out;
  }, []);
  return (
    <group>
      {towers.map((t, i) => (
        <mesh key={i} position={[t.x, t.h / 2 - 2, t.z]}>
          <boxGeometry args={[t.w, t.h, t.w]} />
          <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffe5bc" emissiveIntensity={0.28} color="#28262a" metalness={0.75} roughness={0.3} />
        </mesh>
      ))}
      <mesh rotation-x={-Math.PI / 2} position-y={-2.1}>
        <circleGeometry args={[400, 48]} />
        <meshStandardMaterial color="#09080a" roughness={0.95} />
      </mesh>
    </group>
  );
}

export function Atrium() {
  const wallMarble = useMemo(() => marbleTexture("#0c0b0d", "#e3dac8", null, [6, 2], 13), []);
  const podiumMarble = useMemo(() => marbleTexture("#0b0b0d", "#e7decb", null, [2, 1], 17), []);
  const banners = useMemo(() => [
    editorialBannerTexture("Flagship Atelier", "MEMEX CORP", "CURATED COLLECTION · LEVEL 01", 1),
    editorialBannerTexture("Haute Metaverse", "HOLOMALL", "ARCHITECTURAL LUXURY GALLERY", 2),
    editorialBannerTexture("Limited Editions", "SIGNATURE", "DESIGNED IN DETAIL · CRAFTED TO LAST", 3),
    editorialBannerTexture("Private Salon", "ATELIER", "WALK THE FLOOR · COLLECT ORIGINALS", 4),
  ], []);
  const columns = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2);
  const fronts = Array.from({ length: 6 }, (_, i) => Math.PI * 0.2 + (i / 5) * Math.PI * 0.6);
  return (
    <group>
      {/* Grand rotating crystal chandelier */}
      <CrystalChandelier y={17.2} scale={1.1} />

      {/* Central 2-tier Nero Marquina & gold showcase podium with sculptural bonsai */}
      <group>
        <mesh position-y={0.26} receiveShadow castShadow>
          <cylinderGeometry args={[PODIUM_R, PODIUM_R + 0.18, 0.52, 64]} />
          <meshPhysicalMaterial map={podiumMarble} roughness={0.14} clearcoat={0.95} />
        </mesh>
        <mesh position-y={0.03} rotation-x={Math.PI / 2}>
          <torusGeometry args={[PODIUM_R + 0.26, 0.035, 8, 96]} />
          <Gold glow={2.6} />
        </mesh>
        <mesh position-y={0.53} rotation-x={Math.PI / 2}>
          <torusGeometry args={[PODIUM_R, 0.025, 8, 96]} />
          <Gold />
        </mesh>
        <mesh position-y={0.72} receiveShadow castShadow>
          <cylinderGeometry args={[2.9, 3.05, 0.4, 56]} />
          <meshPhysicalMaterial map={podiumMarble} roughness={0.14} clearcoat={0.95} />
        </mesh>
        <mesh position-y={0.93} rotation-x={Math.PI / 2}>
          <torusGeometry args={[2.9, 0.022, 8, 80]} />
          <Gold glow={2.2} />
        </mesh>
        <Bonsai position={[0, 0.92, -0.55]} scale={1.35} />
        <BoutiqueBags position={[0, 0.92, 0.65]} />
      </group>

      {/* Architectural colonnade: Nero Marquina columns with brushed-gold plinths and capitals */}
      {columns.map((a, i) => {
        const cx = Math.cos(a) * (ATRIUM_R - 1.4), cz = Math.sin(a) * (ATRIUM_R - 1.4);
        // Keep the monumental entrance opening to the Flagship Gallery clear
        if (cz < -ATRIUM_R * 0.72 && Math.abs(cx) < STORE.doorHalf + 3) return null;
        return (
          <group key={i} position={[cx, 0, cz]}>
            <mesh position-y={0.45} castShadow receiveShadow><cylinderGeometry args={[0.88, 0.96, 0.9, 24]} /><meshPhysicalMaterial color="#0e0d0f" roughness={0.18} clearcoat={0.8} /></mesh>
            <mesh position-y={0.94} rotation-x={Math.PI / 2}><torusGeometry args={[0.82, 0.04, 8, 32]} /><Gold /></mesh>
            <mesh position-y={9.4} castShadow><cylinderGeometry args={[0.62, 0.72, 16.8, 20]} /><meshPhysicalMaterial map={podiumMarble} roughness={0.22} clearcoat={0.65} /></mesh>
            <mesh position-y={17.85} rotation-x={Math.PI / 2}><torusGeometry args={[0.74, 0.06, 8, 32]} /><Gold /></mesh>
          </group>
        );
      })}

      {/* Mezzanine balcony ring with brushed-gold soffit LED & smoked glass balustrade */}
      <mesh position-y={9} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[ATRIUM_R - 8, ATRIUM_R + 2, 96, 1]} />
        <meshPhysicalMaterial color="#0c0b0d" roughness={0.22} clearcoat={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={8.85}>
        <cylinderGeometry args={[ATRIUM_R - 8, ATRIUM_R - 8, 0.35, 96, 1, true]} />
        <meshPhysicalMaterial color="#0b0a0c" roughness={0.18} clearcoat={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={8.68} rotation-x={Math.PI / 2}>
        <torusGeometry args={[ATRIUM_R - 8, 0.055, 8, 144]} />
        <Gold glow={2.6} />
      </mesh>
      <mesh position-y={9.7}>
        <cylinderGeometry args={[ATRIUM_R - 8, ATRIUM_R - 8, 1.3, 96, 1, true]} />
        <meshPhysicalMaterial color="#d8d0c4" transparent opacity={0.14} roughness={0.05} metalness={0.2} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position-y={10.36} rotation-x={Math.PI / 2}>
        <torusGeometry args={[ATRIUM_R - 8, 0.045, 8, 144]} />
        <Gold />
      </mesh>

      {/* Coffered architectural ceiling halo & glass oculus dome */}
      {[ATRIUM_R - 2, ATRIUM_R - 14, 18, 9].map((r, i) => (
        <mesh key={r} position-y={18.0 - i * 0.05} rotation-x={Math.PI / 2}>
          <torusGeometry args={[r, 0.08, 10, 144]} />
          <Gold glow={2.4 - i * 0.25} />
        </mesh>
      ))}
      <mesh position-y={18}>
        <sphereGeometry args={[ATRIUM_R + 2, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2.6]} />
        <meshPhysicalMaterial color="#181b22" transparent opacity={0.22} roughness={0.08} metalness={0.3} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position-y={18}>
        <sphereGeometry args={[ATRIUM_R + 2.05, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2.6]} />
        <meshBasicMaterial color="#7d6a49" wireframe transparent opacity={0.2} />
      </mesh>

      {/* Double-height Nero Marquina outer rotunda drum */}
      <mesh position-y={9}>
        <cylinderGeometry args={[ATRIUM_R + 2, ATRIUM_R + 2, 18, 96, 1, true]} />
        <meshPhysicalMaterial map={wallMarble} roughness={0.22} clearcoat={0.7} side={THREE.BackSide} />
      </mesh>

      {/* Perimeter luxury boutique facades with brushed-gold mullions */}
      {fronts.map((a, i) => (
        <group key={i} position={[Math.cos(a) * (ATRIUM_R + 1.0), 0, Math.sin(a) * (ATRIUM_R + 1.0)]} rotation-y={-a - Math.PI / 2}>
          <mesh position-y={3.8}><boxGeometry args={[10.4, 7.6, 0.28]} /><meshPhysicalMaterial color="#121114" metalness={0.35} roughness={0.08} transparent opacity={0.78} /></mesh>
          <mesh position-y={7.75}><boxGeometry args={[10.8, 0.22, 0.45]} /><Gold /></mesh>
          {[-5.2, 0, 5.2].map((mx) => (
            <mesh key={mx} position={[mx, 3.8, 0.16]}><boxGeometry args={[0.1, 7.6, 0.1]} /><Gold /></mesh>
          ))}
          <mesh position={[0, 4.1, 0.18]}><planeGeometry args={[5.4, 3.4]} /><meshBasicMaterial map={banners[i % banners.length] ?? null} /></mesh>
        </group>
      ))}

      {/* Curved upper-mezzanine editorial campaign panels */}
      {([Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75] as const).map((t, i) => (
        <mesh key={t} position-y={13.5}>
          <cylinderGeometry args={[ATRIUM_R + 1.2, ATRIUM_R + 1.2, 5.2, 36, 1, true, t - 0.18, 0.36]} />
          <meshBasicMaterial map={banners[i % banners.length] ?? null} side={THREE.BackSide} />
        </mesh>
      ))}
    </group>
  );
}

export function Flagship() {
  const sign = useMemo(() => galleryTitleTexture("MEMEX CORP", "FLAGSHIP ATELIER · OFFICIAL COLLECTION"), []);
  const wallMarble = useMemo(() => marbleTexture("#0c0b0d", "#e5dcc9", null, [5, 2], 23), []);
  const backMarble = useMemo(() => marbleTexture("#0a0a0c", "#e2d8c3", null, [3, 2], 31), []);
  const sky = useMemo(() => skylineTexture(), []);
  const { minX, maxX, minZ, maxZ, doorHalf } = STORE;
  const w = maxX - minX, d = maxZ - minZ, cz = (minZ + maxZ) / 2, h = 12;
  const bays = Array.from({ length: 8 }, (_, i) => minZ + 6 + i * ((d - 12) / 7));
  const pilasters = Array.from({ length: 12 }, (_, i) => minZ + 3 + i * ((d - 6) / 11));

  return (
    <group>
      {/* Subtle brushed-gold ceremonial boulevard inlay rails on the reflective floor */}
      {[-4.2, 4.2].map((bx) => (
        <mesh key={bx} position={[bx, 0.015, cz]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.09, d - 6]} />
          <Gold />
        </mesh>
      ))}

      {/* Nero Marquina veined marble gallery walls */}
      <mesh position={[0, h / 2, minZ]} receiveShadow><boxGeometry args={[w, h, 0.6]} /><meshPhysicalMaterial map={backMarble} roughness={0.2} clearcoat={0.75} /></mesh>
      <mesh position={[minX, h / 2, cz]} receiveShadow><boxGeometry args={[0.6, h, d]} /><meshPhysicalMaterial map={wallMarble} roughness={0.2} clearcoat={0.75} /></mesh>
      <mesh position={[maxX, h / 2, cz]} receiveShadow><boxGeometry args={[0.6, h, d]} /><meshPhysicalMaterial map={wallMarble} roughness={0.2} clearcoat={0.75} /></mesh>
      <mesh position={[(minX - doorHalf) / 2, h / 2, maxZ]} receiveShadow><boxGeometry args={[-doorHalf - minX, h, 0.6]} /><meshPhysicalMaterial map={backMarble} roughness={0.2} clearcoat={0.75} /></mesh>
      <mesh position={[(maxX + doorHalf) / 2, h / 2, maxZ]} receiveShadow><boxGeometry args={[maxX - doorHalf, h, 0.6]} /><meshPhysicalMaterial map={backMarble} roughness={0.2} clearcoat={0.75} /></mesh>
      <mesh position={[0, h - 1.1, maxZ]}><boxGeometry args={[doorHalf * 2, 2.2, 0.6]} /><meshPhysicalMaterial map={backMarble} roughness={0.2} clearcoat={0.75} /></mesh>

      {/* Architectural coffered obsidian ceiling with warm perimeter gold coves */}
      <mesh position={[0, h, cz]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color="#09080a" roughness={0.55} side={THREE.DoubleSide} />
      </mesh>
      {[minX + 0.55, maxX - 0.55].map((wx) => (
        <group key={wx}>
          <mesh position={[wx, h - 0.2, cz]}><boxGeometry args={[0.08, 0.08, d - 1]} /><Gold glow={2.2} /></mesh>
          <mesh position={[wx, 0.14, cz]}><boxGeometry args={[0.06, 0.28, d - 1]} /><Gold /></mesh>
        </group>
      ))}

      {/* Rhythmic brushed-gold vertical wall pilasters dividing gallery bays */}
      {pilasters.map((pz, i) => (
        <group key={i}>
          <mesh position={[minX + 0.36, h / 2, pz]}><boxGeometry args={[0.1, h - 0.5, 0.14]} /><Gold /></mesh>
          <mesh position={[maxX - 0.36, h / 2, pz]}><boxGeometry args={[0.1, h - 0.5, 0.14]} /><Gold /></mesh>
        </group>
      ))}

      {/* Monumental grand portal archway & engraved gold MEMEX CORP fascia */}
      <mesh position={[0, h + 2.2, maxZ + 0.36]}><boxGeometry args={[21.4, 5.4, 0.38]} /><Gold /></mesh>
      <mesh position={[0, h + 2.2, maxZ + 0.58]}><planeGeometry args={[20.8, 5.0]} /><meshBasicMaterial map={sign} /></mesh>
      <mesh position={[0, h - 2.22, maxZ + 0.34]}><boxGeometry args={[doorHalf * 2 + 0.6, 0.14, 0.16]} /><Gold glow={2.6} /></mesh>
      {[-doorHalf, doorHalf].map((dx) => (
        <group key={dx} position={[dx, 0, maxZ + 0.34]}>
          <mesh position-y={(h - 2.2) / 2}><boxGeometry args={[0.42, h - 2.2, 0.42]} /><meshPhysicalMaterial color="#0b0a0c" roughness={0.14} clearcoat={1} /></mesh>
          <mesh position={[dx < 0 ? 0.24 : -0.24, (h - 2.2) / 2, 0.16]}><boxGeometry args={[0.08, h - 2.2, 0.08]} /><Gold glow={2.8} /></mesh>
        </group>
      ))}

      {/* Back focal monument wall: engraved MEMEX CORP centerpiece flanked by dusk skyline terrace windows */}
      <group position={[0, 0, minZ + 0.42]}>
        <mesh position={[0, 6.2, 0]}><boxGeometry args={[17.2, 4.6, 0.18]} /><Gold /></mesh>
        <mesh position={[0, 6.2, 0.12]}><planeGeometry args={[16.8, 4.2]} /><meshBasicMaterial map={sign} /></mesh>
        {[-17, 17].map((wx) => (
          <group key={wx} position={[wx, 5.4, 0]}>
            <mesh><planeGeometry args={[12.4, 7.6]} /><meshBasicMaterial map={sky} /></mesh>
            {[-6.2, -2.1, 2.1, 6.2].map((mx) => (
              <mesh key={mx} position={[mx, 0, 0.08]}><boxGeometry args={[0.1, 7.8, 0.1]} /><Gold /></mesh>
            ))}
            {[-3.85, 3.85].map((my) => (
              <mesh key={my} position={[0, my, 0.08]}><boxGeometry args={[12.6, 0.1, 0.1]} /><Gold /></mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Coffered ceiling architectural brass light beams + warm museum gallery lighting */}
      {bays.map((z, i) => (
        <group key={i}>
          <mesh position={[0, h - 0.35, z]}><boxGeometry args={[w - 8, 0.14, 0.36]} /><meshPhysicalMaterial color="#121114" roughness={0.3} metalness={0.6} /></mesh>
          <mesh position={[0, h - 0.44, z]}><boxGeometry args={[w - 10, 0.05, 0.12]} /><Gold glow={2.2} /></mesh>
          {i % 2 === 0 && (
            <>
              <pointLight position={[0, h - 1.8, z]} intensity={55} distance={26} color="#ffe8c4" />
              <pointLight position={[-17, h - 2.4, z]} intensity={32} distance={18} color="#fff0d8" />
              <pointLight position={[17, h - 2.4, z]} intensity={32} distance={18} color="#fff0d8" />
            </>
          )}
        </group>
      ))}
    </group>
  );
}
