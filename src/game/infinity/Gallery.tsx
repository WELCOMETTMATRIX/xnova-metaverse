import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useHalls, useMuseum } from "./lib/museum-store";
import { CHAIN_LABEL, HALLS, HALL_LABEL, creatorLabel, formatAmount, hallLength, type HallId, type Nft } from "./lib/nft-types";
import { Atrium, Floor } from "./Architecture";
import { Bonsai, Chandelier, Gold, Pedestal } from "./Props";
import { marble } from "./textures";
import { useImageTexture } from "./useImageTexture";
import { HALL_ANGLE, HALL_HALF_WIDTH, HALL_LEN, HALL_START, alongOf, interactables } from "./world";

const WINDOW = 24;
const slot = (i: number) => ({ side: i % 2 ? 1 : -1, along: HALL_START + 5 + Math.floor(i / 2) * SPACING });
const Y = new THREE.Vector3(0, 1, 0);

/** World position and facing of the i-th work in a chain's hall. */
export function framePose(hall: HallId, i: number) {
  const { side, along } = slot(i);
  const th = HALL_ANGLE[hall];
  return {
    pos: new THREE.Vector3(side * WALL_X, 2.3, along).applyAxisAngle(Y, th),
    normal: new THREE.Vector3(-side, 0, 0).applyAxisAngle(Y, th),
  };
}
const WALL_X = HALL_HALF_WIDTH - 0.1;

const SPACING = 3;
const tmp = new THREE.Vector3();

function sized(url: string | null) {
  if (!url) return undefined;
  return url.includes("seadn.io") && !url.includes("?") ? `${url}?w=640` : url;
}

function textCanvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function fit(g: CanvasRenderingContext2D, s: string, max: number) {
  if (g.measureText(s).width <= max) return s;
  let t = s;
  while (t.length > 1 && g.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t}…`;
}

function Plaque({ nft, creator, floor }: { nft: Nft; creator: string; floor: string }) {
  const tex = useMemo(
    () =>
      textCanvas(768, 240, (g) => {
        g.fillStyle = "#0d0c0a";
        g.fillRect(0, 0, 768, 240);
        g.strokeStyle = "#c9a45c";
        g.lineWidth = 3;
        g.strokeRect(6, 6, 756, 228);
        g.fillStyle = "#f4e6c4";
        g.font = "500 44px 'Cinzel', serif";
        g.fillText(fit(g, nft.name, 710), 30, 72);
        g.fillStyle = "#c9a45c";
        g.font = "400 30px 'Jost', sans-serif";
        g.fillText(fit(g, `by ${creator}`, 710), 30, 122);
        g.fillStyle = "#8a8272";
        g.font = "400 24px 'Jost', sans-serif";
        g.fillText(fit(g, `${CHAIN_LABEL[nft.chain].toUpperCase()} · ${nft.collection}`, 710), 30, 162);
        g.fillStyle = "#e9d29a";
        g.font = "500 28px 'Jost', sans-serif";
        g.fillText(fit(g, `Floor ${floor}`, 710), 30, 208);
      }),
    [nft, creator, floor],
  );
  return (
    <mesh position={[0, -1.6, 0.03]}>
      <planeGeometry args={[1.6, 0.5]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

function Artwork({ nft, near }: { nft: Nft; near: boolean }) {
  const tex = useImageTexture(near ? sized(nft.image) : undefined);
  const img = tex?.image as { width?: number; height?: number } | undefined;
  const a = img?.width && img?.height ? img.width / img.height : 1;
  const w = a >= 1 ? 2.2 : 2.2 * a;
  const h = a >= 1 ? 2.2 / a : 2.2;
  return (
    <mesh position={[0, 0, 0.06]}>
      <planeGeometry args={[w, h]} />
      {tex ? <meshBasicMaterial map={tex} toneMapped={false} /> : <meshStandardMaterial color="#16140f" roughness={0.6} />}
    </mesh>
  );
}

function Frame({ nft, position, rotY }: { nft: Nft; position: [number, number, number]; rotY: number }) {
  const ref = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const [near, setNear] = useState(false);
  const tick = useRef(Math.floor(Math.random() * 20));
  const active = useMuseum((s) => s.hovered === nft.key || s.selectedId === nft.key);
  const creator = useMuseum((s) => creatorLabel(s.infos[nft.collKey]));
  const floor = useMuseum((s) => { const i = s.infos[nft.collKey]; return i ? formatAmount(i.floor, i.floorSymbol) : "…"; });

  useEffect(() => {
    const o = ref.current;
    if (!o) return;
    interactables.push(o);
    return () => {
      const i = interactables.indexOf(o);
      if (i >= 0) interactables.splice(i, 1);
    };
  }, []);

  useFrame(() => {
    if (near || ++tick.current % 20) return;
    const o = ref.current;
    if (o && o.getWorldPosition(tmp).distanceTo(camera.position) < 30) setNear(true);
  });

  return (
    <group ref={ref} position={position} rotation-y={rotY} userData={{ productId: nft.key, focusY: -0.2, focusDist: 3.1 }}>
      <mesh>
        <boxGeometry args={[2.5, 2.5, 0.08]} />
        <meshStandardMaterial color="#0a0908" roughness={0.4} />
      </mesh>
      {[
        [0, 1.27, 2.6, 0.05],
        [0, -1.27, 2.6, 0.05],
        [1.27, 0, 0.05, 2.6],
        [-1.27, 0, 0.05, 2.6],
      ].map(([x, y, w, h]) => (
        <mesh key={`${x}${y}`} position={[x!, y!, 0.05]}>
          <boxGeometry args={[w!, h!, 0.05]} />
          <Gold glow={active ? 6 : 0} />
        </mesh>
      ))}
      <Artwork nft={nft} near={near} />
      {near && <Plaque nft={nft} creator={creator} floor={floor} />}
      {/* picture light */}
      <mesh position={[0, 1.55, 0.25]}>
        <boxGeometry args={[1.4, 0.05, 0.08]} />
        <meshStandardMaterial color="#fff1d6" emissive="#ffe8c0" emissiveIntensity={2.5} toneMapped={false} />
      </mesh>
    </group>
  );
}

function HallSign({ hall, count, loading }: { hall: HallId; count: number; loading: boolean }) {
  const tex = useMemo(
    () =>
      textCanvas(1024, 256, (g) => {
        g.textAlign = "center";
        g.fillStyle = "#f2d9a0";
        g.font = "500 110px 'Cinzel', serif";
        g.font = `500 ${HALL_LABEL[hall].length > 9 ? 84 : 110}px 'Cinzel', serif`;
        g.fillText(HALL_LABEL[hall].toUpperCase(), 512, 130);
        g.fillStyle = "#a8957a";
        g.font = "400 40px 'Jost', sans-serif";
        g.fillText(loading ? "Hanging new works…" : `${count} works in the collection`, 512, 205);
      }),
    [hall, count, loading],
  );
  return (
    <mesh position={[0, 4.6, HALL_START + 0.3]} rotation-y={Math.PI}>
      <planeGeometry args={[6, 1.5]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Hall({ hall, nfts, loading }: { hall: HallId; nfts: Nft[]; loading: boolean }) {
  const L = hallLength(nfts.length);
  HALL_LEN[hall] = L;
  const mid = HALL_START + L / 2;
  const end = HALL_START + L;
  const rot = HALL_ANGLE[hall];
  const { camera } = useThree();
  const [at, setAt] = useState(0);
  const tick = useRef(0);
  // Only the hall you stand in (or face from the rotunda) hangs its frames, keeping draw calls low.
  const room = useMuseum((s) => s.room);
  const show = room === hall || room === "atrium";
  useFrame(() => {
    if (++tick.current % 15) return;
    const a = Math.round(alongOf(hall, camera.position.x, camera.position.z) / 6) * 6;
    if (a !== at) setAt(a);
  });
  const wall = useMemo(() => marble("black", 2), []);
  const strips = Array.from({ length: Math.floor(L / 8) }, (_, i) => HALL_START + 4 + i * 8);
  return (
    <group rotation-y={rot}>
      {[-HALL_HALF_WIDTH, HALL_HALF_WIDTH].map((x) => (
        <mesh key={x} position={[x, 2.75, mid]} rotation-y={x < 0 ? Math.PI / 2 : -Math.PI / 2}>
          <planeGeometry args={[L, 5.5]} />
          <meshStandardMaterial map={wall} roughness={0.25} metalness={0.1} />
        </mesh>
      ))}
      <mesh position={[0, 2.75, end]} rotation-y={Math.PI}>
        <planeGeometry args={[HALL_HALF_WIDTH * 2, 5.5]} />
        <meshStandardMaterial color="#09090a" />
      </mesh>
      <mesh position={[0, 2.8, end - 0.05]} rotation-y={Math.PI}>
        <torusGeometry args={[1.6, 0.05, 12, 96]} />
        <Gold glow={5} />
      </mesh>
      <mesh position={[0, 5.5, mid]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[HALL_HALF_WIDTH * 2, L]} />
        <meshStandardMaterial color="#0b0b0d" roughness={0.5} />
      </mesh>
      {[-WALL_X, WALL_X].map((x) => (
        <mesh key={`l${x}`} position={[x, 5.3, mid]}>
          <boxGeometry args={[0.05, 0.05, L]} />
          <Gold glow={4} />
        </mesh>
      ))}
      {strips.map((z) => (
        <mesh key={z} position={[0, 5.45, z]}>
          <boxGeometry args={[6, 0.04, 0.12]} />
          <meshStandardMaterial color="#fff1d6" emissive="#ffe8c0" emissiveIntensity={3} toneMapped={false} />
        </mesh>
      ))}
      <HallSign hall={hall} count={nfts.length} loading={loading} />
      {nfts.map((n, i) => {
        const { side, along } = slot(i);
        if (!show || Math.abs(along - at) > (room === "atrium" ? 12 : WINDOW)) return null;
        return <Frame key={n.key} nft={n} position={[side * WALL_X, 2.5, along]} rotY={side > 0 ? -Math.PI / 2 : Math.PI / 2} />;
      })}
    </group>
  );
}

export function Gallery() {
  const halls = useHalls();
  const loading = useMuseum((s) => s.loading);
  const busy = Object.values(loading).some(Boolean);
  const openings = HALLS.map((h) => HALL_ANGLE[h]);
  return (
    <group>
      <Floor />
      <Atrium openings={openings} />
      <Chandelier />
      <Pedestal radius={3.2} height={0.5} />
      <group position={[0, 0.5, 0]}>
        <Pedestal radius={2} height={0.35} />
      </group>
      <Bonsai position={[0, 0.85, 0]} scale={1.2} />
      {HALLS.map((h) => (
        <Hall key={h} hall={h} nfts={halls[h]} loading={h === "creations" ? busy : loading[h]} />
      ))}
    </group>
  );
}
