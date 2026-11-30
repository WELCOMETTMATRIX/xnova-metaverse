import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import Avatar from "./Avatar";
import { createPlayer } from "./sim";
import * as THREE from "three";
import StoreDisplay from "./StoreDisplay";
import ShopPortals from "./ShopPortals";
import type { StoreProduct } from "./printify";
import { BLOCK, CITY_HALF, HUB, PORTAL_RING, TOWERS, PLAZA_OBJECTS } from "./city";
import RoomObjectMesh from "./RoomObjects";
import NftDisplay from "./NftDisplay";
import type { Nft } from "./nft";
import type { Theme } from "./rooms";

export const MAX_PORTALS = 12;
export function portalLayout(n: number) { return Array.from({ length: Math.min(n, MAX_PORTALS) }, (_, i) => { const a = ((i + 0.5) / Math.min(n, MAX_PORTALS)) * Math.PI * 2; return { x: Math.sin(a) * PORTAL_RING, z: Math.cos(a) * PORTAL_RING, a }; }); }
export const HUB_DOOR = { x: HUB.x, z: HUB.z + 4.5 };

function facadeTexture() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = c.getContext("2d")!;
  const e = document.createElement("canvas"); e.width = 256; e.height = 256;
  const ge = e.getContext("2d")!;
  g.fillStyle = "#3a4552"; g.fillRect(0, 0, 256, 256);
  ge.fillStyle = "#000"; ge.fillRect(0, 0, 256, 256);
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const px = x * 32, py = y * 32;
    g.fillStyle = "#c9ccd0"; g.fillRect(px, py, 32, 3); g.fillRect(px, py, 2, 32);
    const tone = 40 + r() * 40;
    g.fillStyle = `rgb(${tone + 20},${tone + 45},${tone + 70})`; g.fillRect(px + 3, py + 4, 28, 26);
    if (r() > 0.62) { const w = 200 + r() * 55; ge.fillStyle = `rgb(${w},${w * 0.86},${w * 0.66})`; ge.fillRect(px + 3, py + 4, 28, 26); }
  }
  const t = new THREE.CanvasTexture(c), te = new THREE.CanvasTexture(e);
  for (const x of [t, te]) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; }
  return { map: t, emissive: te };
}

/** Shader patch: facade UVs from world-scaled instance coordinates so windows never stretch. */
function patchFacade(m: THREE.Material) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
      vec3 sp = (instanceMatrix * vec4(position, 0.0)).xyz;
      float sy = length(instanceMatrix[1].xyz);
      float horiz = abs(normal.x) > 0.5 ? sp.z : sp.x;
      vec2 fuv = abs(normal.y) > 0.5 ? vec2(0.001, 0.001) : vec2(horiz / 22.0, (sp.y + sy * 0.5) / 22.0);
      #ifdef USE_MAP
        vMapUv = fuv;
      #endif
      #ifdef USE_EMISSIVEMAP
        vEmissiveMapUv = fuv;
      #endif`);
  };
}

const TOWER_TINTS = ["#9fb3c8", "#d6cfc2", "#7f95a6", "#c2b49a"];

function Towers({ theme }: { theme: Theme }) {
  const body = useRef<THREE.InstancedMesh>(null);
  const crown = useRef<THREE.InstancedMesh>(null);
  const tex = useMemo(facadeTexture, []);
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: tex.map, emissiveMap: tex.emissive, emissive: new THREE.Color("#ffd29a"), roughness: 0.18, metalness: 0.35 });
    patchFacade(m);
    return m;
  }, [tex]);
  useEffect(() => { mat.emissiveIntensity = theme === "night" ? 1.4 : theme === "dusk" ? 0.12 : 0.0; }, [theme, mat]);
  useEffect(() => {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    TOWERS.forEach((t, i) => {
      m4.compose(new THREE.Vector3(t.x, t.h / 2, t.z), q, new THREE.Vector3(t.w, t.h, t.d));
      body.current?.setMatrixAt(i, m4);
      body.current?.setColorAt(i, new THREE.Color(TOWER_TINTS[t.style] ?? "#aaa"));
      const ch = t.crown > 0.5 ? 3 + t.crown * 8 : 1.2;
      const cs = t.crown > 0.5 ? 0.55 : 1.04;
      m4.compose(new THREE.Vector3(t.x, t.h + ch / 2, t.z), q, new THREE.Vector3(t.w * cs, ch, t.d * cs));
      crown.current?.setMatrixAt(i, m4);
    });
    for (const r of [body.current, crown.current]) { if (!r) continue; r.instanceMatrix.needsUpdate = true; if (r.instanceColor) r.instanceColor.needsUpdate = true; r.computeBoundingSphere(); }
    return () => { tex.map.dispose(); tex.emissive.dispose(); mat.dispose(); };
  }, [tex, mat]);
  return (
    <>
      <instancedMesh ref={body} args={[undefined, mat, TOWERS.length]} castShadow receiveShadow><boxGeometry /></instancedMesh>
      <instancedMesh ref={crown} args={[undefined, undefined, TOWERS.length]} castShadow><boxGeometry /><meshStandardMaterial color="#3a4048" metalness={0.85} roughness={0.25} /></instancedMesh>
    </>
  );
}

function createGroundTexture(
  baseTone: number,
  variation: number,
  initialSeed: number,
  redOffset = 0,
  greenOffset = 0,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create the ground texture canvas.");

  const image = context.createImageData(canvas.width, canvas.height);
  let seed = initialSeed;
  for (let index = 0; index < image.data.length; index += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const tone = baseTone + ((seed >>> 24) % variation);
    image.data[index] = tone + redOffset;
    image.data[index + 1] = tone + greenOffset;
    image.data[index + 2] = tone;
    image.data[index + 3] = 255;
  }
  context.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function Ground() {
  const concreteMap = useMemo(
    () => createGroundTexture(150, 42, 0x6c2afd33, 9, 6),
    [],
  );
  const asphaltMap = useMemo(
    () => createGroundTexture(45, 28, 0x8f6e692a, -2, -1),
    [],
  );
  const maps = useMemo(
    () =>
      [concreteMap, asphaltMap].map((source, i) => {
        const texture = source.clone();
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(i === 0 ? 10 : 120, i === 0 ? 10 : 120);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        texture.needsUpdate = true;
        return texture;
      }),
    [concreteMap, asphaltMap],
  );
  const walks = useRef<THREE.InstancedMesh>(null);
  const blocks = useMemo(() => { const o: { x: number; z: number }[] = []; for (let bx = -5; bx <= 4; bx++) for (let bz = -5; bz <= 4; bz++) { const x = bx * BLOCK + BLOCK / 2, z = bz * BLOCK + BLOCK / 2; if (Math.hypot(x, z) < 52) continue; o.push({ x, z }); } return o; }, []);
  useEffect(() => { const m = new THREE.Matrix4(); blocks.forEach((b, i) => { m.compose(new THREE.Vector3(b.x, 0.1, b.z), new THREE.Quaternion(), new THREE.Vector3(BLOCK - 10, 0.2, BLOCK - 10)); walks.current?.setMatrixAt(i, m); }); if (walks.current) { walks.current.instanceMatrix.needsUpdate = true; walks.current.computeBoundingSphere(); } }, [blocks]);
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[CITY_HALF * 2.6, CITY_HALF * 2.6]} /><meshStandardMaterial map={maps[1] ?? null} color="#6d6a68" roughness={0.92} /></mesh>
      <instancedMesh ref={walks} args={[undefined, undefined, blocks.length]} receiveShadow><boxGeometry /><meshStandardMaterial map={maps[0] ?? null} color="#b8b2a8" roughness={0.85} /></instancedMesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.06} receiveShadow><circleGeometry args={[47, 96]} /><meshStandardMaterial map={maps[0] ?? null} color="#9c978f" roughness={0.7} /></mesh>
      {[12, 22, 36].map((r) => <mesh key={r} rotation-x={-Math.PI / 2} position-y={0.08}><ringGeometry args={[r, r + 0.35, 128]} /><meshStandardMaterial color="#b89355" metalness={0.9} roughness={0.3} /></mesh>)}
      <RoadLines />
    </>
  );
}

function RoadLines() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const marks = useMemo(() => { const o: { x: number; z: number; r: number }[] = []; for (let k = -5; k <= 5; k++) { const v = k * BLOCK; for (let p = -CITY_HALF; p < CITY_HALF; p += 6) { if (Math.hypot(v, p) < 50) continue; o.push({ x: v, z: p, r: 0 }, { x: p, z: v, r: 1 }); } } return o; }, []);
  useEffect(() => { const m = new THREE.Matrix4(); marks.forEach((p, i) => { m.compose(new THREE.Vector3(p.x, 0.03, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, p.r ? Math.PI / 2 : 0)), new THREE.Vector3(0.18, 2.6, 1)); ref.current?.setMatrixAt(i, m); }); if (ref.current) { ref.current.instanceMatrix.needsUpdate = true; ref.current.computeBoundingSphere(); } }, [marks]);
  return <instancedMesh ref={ref} args={[undefined, undefined, marks.length]}><planeGeometry /><meshStandardMaterial color="#e8dcb8" roughness={1} /></instancedMesh>;
}

function StreetLife({ theme }: { theme: Theme }) {
  const trees = useRef<THREE.InstancedMesh>(null), trunks = useRef<THREE.InstancedMesh>(null), lamps = useRef<THREE.InstancedMesh>(null), heads = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => { const o: { x: number; z: number; tree: boolean }[] = []; let i = 0; for (let bx = -5; bx <= 4; bx++) for (let bz = -5; bz <= 4; bz++) { const cx = bx * BLOCK + BLOCK / 2, cz = bz * BLOCK + BLOCK / 2; if (Math.hypot(cx, cz) < 52) continue; const e = (BLOCK - 10) / 2 - 1; for (const [dx, dz] of [[-e, -e], [e, -e], [-e, e], [e, e], [0, e], [0, -e], [e, 0], [-e, 0]] as const) o.push({ x: cx + dx, z: cz + dz, tree: i++ % 2 === 0 }); } for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; o.push({ x: Math.sin(a) * 46, z: Math.cos(a) * 46, tree: k % 2 === 0 }); } return o; }, []);
  const t = spots.filter((s) => s.tree), l = spots.filter((s) => !s.tree);
  useEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    t.forEach((s, i) => { const k = 0.8 + ((i * 37) % 10) / 20; m.compose(new THREE.Vector3(s.x, 3.4 * k, s.z), q, new THREE.Vector3(2.2 * k, 2.6 * k, 2.2 * k)); trees.current?.setMatrixAt(i, m); m.compose(new THREE.Vector3(s.x, 1.1, s.z), q, new THREE.Vector3(1, 2.2, 1)); trunks.current?.setMatrixAt(i, m); });
    l.forEach((s, i) => { m.compose(new THREE.Vector3(s.x, 2.6, s.z), q, new THREE.Vector3(1, 5.2, 1)); lamps.current?.setMatrixAt(i, m); m.compose(new THREE.Vector3(s.x, 5.3, s.z), q, new THREE.Vector3(1, 1, 1)); heads.current?.setMatrixAt(i, m); });
    for (const r of [trees.current, trunks.current, lamps.current, heads.current]) if (r) { r.instanceMatrix.needsUpdate = true; r.computeBoundingSphere(); }
  }, [t, l]);
  const lit = theme === "night" || theme === "dusk";
  return (
    <>
      <instancedMesh ref={trees} args={[undefined, undefined, t.length]} castShadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#557a45" roughness={0.9} flatShading /></instancedMesh>
      <instancedMesh ref={trunks} args={[undefined, undefined, t.length]} castShadow><cylinderGeometry args={[0.12, 0.18, 1, 6]} /><meshStandardMaterial color="#5a4030" /></instancedMesh>
      <instancedMesh ref={lamps} args={[undefined, undefined, l.length]} castShadow><cylinderGeometry args={[0.06, 0.09, 1, 6]} /><meshStandardMaterial color="#2a2e34" metalness={0.8} roughness={0.3} /></instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, l.length]}><boxGeometry args={[0.5, 0.14, 0.9]} /><meshStandardMaterial color="#fff1d0" emissive="#ffd9a0" emissiveIntensity={lit ? 4 : 0.3} toneMapped={false} /></instancedMesh>
    </>
  );
}

const CARS = 46;
const CAR_COLORS = ["#c23b2e", "#e8e4dc", "#1d2430", "#3a6ea5", "#d9a441", "#4a4f57", "#6b8e5a"];
function Traffic() {
  const body = useRef<THREE.InstancedMesh>(null), cab = useRef<THREE.InstancedMesh>(null);
  const cars = useMemo(() => Array.from({ length: CARS }, (_, i) => ({ lane: ((i * 7) % 11) - 5, axis: i % 2, dir: i % 4 < 2 ? 1 : -1, off: (i * 53) % (CITY_HALF * 2), speed: 9 + (i % 5) * 2.5 })), []);
  useEffect(() => { cars.forEach((_, i) => body.current?.setColorAt(i, new THREE.Color(CAR_COLORS[i % CAR_COLORS.length]))); if (body.current?.instanceColor) body.current.instanceColor.needsUpdate = true; }, [cars]);
  const m = useMemo(() => new THREE.Matrix4(), []), q = useMemo(() => new THREE.Quaternion(), []), v = useMemo(() => new THREE.Vector3(), []), sc = useMemo(() => new THREE.Vector3(), []);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    cars.forEach((c, i) => {
      let p = ((c.off + t * c.speed * c.dir) % (CITY_HALF * 2) + CITY_HALF * 2) % (CITY_HALF * 2) - CITY_HALF;
      const laneOff = c.dir * 2.2, road = c.lane * BLOCK + laneOff;
      if (Math.hypot(road, p) < 50) p = p > 0 ? 50 + (p % 10) : -50 - (Math.abs(p) % 10);
      const x = c.axis ? p : road, z = c.axis ? road : p;
      q.setFromAxisAngle(v.set(0, 1, 0), c.axis ? (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : c.dir > 0 ? 0 : Math.PI);
      m.compose(v.set(x, 0.55, z), q, sc.set(1.9, 0.8, 4.2)); body.current?.setMatrixAt(i, m);
      m.compose(v.set(x, 1.2, z), q, sc.set(1.6, 0.6, 2.2)); cab.current?.setMatrixAt(i, m);
    });
    if (body.current) body.current.instanceMatrix.needsUpdate = true;
    if (cab.current) cab.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={body} args={[undefined, undefined, CARS]} castShadow frustumCulled={false}><boxGeometry /><meshStandardMaterial metalness={0.7} roughness={0.25} /></instancedMesh>
      <instancedMesh ref={cab} args={[undefined, undefined, CARS]} frustumCulled={false}><boxGeometry /><meshStandardMaterial color="#15191f" metalness={0.9} roughness={0.1} /></instancedMesh>
    </>
  );
}

function Monument() {
  const rings = useRef<THREE.Group>(null);
  useFrame((s) => { if (rings.current) { rings.current.rotation.y = s.clock.elapsedTime * 0.25; rings.current.children.forEach((c, i) => (c.rotation.x = Math.sin(s.clock.elapsedTime * 0.4 + i) * 0.4)); } });
  return (
    <group>
      <mesh position-y={0.6} castShadow receiveShadow><cylinderGeometry args={[4.6, 5, 1.2, 64]} /><meshStandardMaterial color="#e3dccd" roughness={0.5} /></mesh>
      <mesh position-y={1.25} rotation-x={-Math.PI / 2}><circleGeometry args={[4.2, 64]} /><meshPhysicalMaterial color="#5d8fa8" roughness={0.05} metalness={0.1} clearcoat={1} /></mesh>
      <mesh position-y={9} castShadow><cylinderGeometry args={[0.15, 0.9, 16, 6]} /><meshStandardMaterial color="#2b3038" metalness={0.9} roughness={0.2} /></mesh>
      <group ref={rings} position-y={11}>
        {[3.2, 2.4, 1.6].map((r, i) => <mesh key={r} rotation-z={i * 0.6}><torusGeometry args={[r, 0.09, 12, 96]} /><meshStandardMaterial color="#d8b36a" metalness={1} roughness={0.15} emissive="#a8782a" emissiveIntensity={0.4} /></mesh>)}
      </group>
      <Text position={[0, 1.6, 4.7]} fontSize={0.7} color="#2a2420" letterSpacing={0.2}>XNOVA</Text>
    </group>
  );
}

export type PortalRoom = { id: string; title: string; owner: string; game: boolean };
function Portals({ rooms }: { rooms: PortalRoom[] }) {
  const ref = useRef<THREE.Group>(null);
  const pos = portalLayout(rooms.length);
  useFrame((s) => ref.current?.children.forEach((g, i) => { const disc = g.children[1]; if (disc) disc.rotation.z = s.clock.elapsedTime * (0.5 + i * 0.05); const ring = g.children[0]; if (ring) ring.position.y = 2.4 + Math.sin(s.clock.elapsedTime * 1.2 + i) * 0.08; }));
  if (!rooms.length) {
    return (
      <group position={[0, 0, PORTAL_RING]} rotation-y={0}>
        <Text position={[0, 4, 0]} fontSize={0.7} color="#ffd9a0" outlineWidth={0.03} outlineColor="#2a1a0a" rotation-y={Math.PI}>PUBLIC REALITIES</Text>
        <Text position={[0, 3.2, 0]} fontSize={0.3} color="#ffffff" rotation-y={Math.PI}>Build the first world at the Creator Hub →</Text>
      </group>
    );
  }
  return (
    <group ref={ref}>
      {pos.map((p, i) => { const r = rooms[i]!; const col = r.game ? "#ff9d42" : "#5ec8ff"; return (
        <group key={r.id} position={[p.x, 0, p.z]} rotation-y={p.a + Math.PI}>
          <mesh position-y={2.4}><torusGeometry args={[1.8, 0.14, 20, 72]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={2.4} toneMapped={false} /></mesh>
          <mesh position-y={2.4}><circleGeometry args={[1.66, 48]} /><meshBasicMaterial color={col} transparent opacity={0.32} side={THREE.DoubleSide} depthWrite={false} /></mesh>
          <mesh position-y={0.12} receiveShadow><cylinderGeometry args={[2.3, 2.6, 0.24, 48]} /><meshStandardMaterial color="#e4ddd0" roughness={0.5} /></mesh>
          <mesh position-y={0.25} rotation-x={-Math.PI / 2}><ringGeometry args={[1.9, 2.05, 48]} /><meshBasicMaterial color={col} /></mesh>
          <pointLight position={[0, 2.4, 0.6]} color={col} intensity={8} distance={8} />
          <Text position={[0, 4.75, 0]} fontSize={0.36} maxWidth={4.5} textAlign="center" color="#ffffff" outlineWidth={0.025} outlineColor="#000">{r.title}</Text>
          <Text position={[0, 4.3, 0]} fontSize={0.17} color="#e8e8e8">{`${r.game ? "MINIGAME" : "WORLD"} · by ${r.owner}`}</Text>
        </group>
      ); })}
    </group>
  );
}

function Citizens() {
  const walkers = useMemo(() => {
    const out: { cx: number; cz: number; e: number; t: number; speed: number; tint: string; circle: boolean }[] = [];
    const tints = ["#d9a441", "#5ec8ff", "#e85d75", "#8bd17c", "#b38cff", "#f2f2f2", "#ff8a3d", "#4fd6e0"];
    for (let i = 0; i < 6; i++) out.push({ cx: 0, cz: 0, e: 18 + (i % 3) * 5, t: i * 1.1, speed: (0.05 + (i % 3) * 0.015) * (i % 2 ? 1 : -1), tint: tints[i % tints.length]!, circle: true });
    const blocks = [[1, 0], [0, 1], [-1, -1], [1, -2], [-2, 0], [0, -2]];
    blocks.forEach(([bx, bz], i) => out.push({ cx: bx! * BLOCK + BLOCK / 2, cz: bz! * BLOCK + BLOCK / 2, e: (BLOCK - 10) / 2 - 0.8, t: i * 7, speed: 1.3 + (i % 3) * 0.2, tint: tints[(i + 3) % tints.length]!, circle: false }));
    return out;
  }, []);
  const players = useMemo(() => walkers.map(() => createPlayer()), [walkers]);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 0.05);
    walkers.forEach((w, i) => {
      const p = players[i]!;
      w.t += dt;
      let x: number, z: number;
      if (w.circle) { const a = w.t * w.speed; x = Math.sin(a) * w.e; z = Math.cos(a) * w.e; }
      else {
        const per = 8 * w.e, d = ((w.t * w.speed) % per + per) % per, side = Math.floor(d / (2 * w.e)), u = (d % (2 * w.e)) - w.e;
        const pts = [[u, -w.e], [w.e, u], [-u, w.e], [-w.e, -u]][side]!;
        x = w.cx + pts[0]!; z = w.cz + pts[1]!;
      }
      const vx = (x - p.x) / Math.max(dt, 1e-3), vz = (z - p.z) / Math.max(dt, 1e-3);
      if (Math.hypot(vx, vz) < 20) { p.vx = vx; p.vz = vz; p.heading = Math.atan2(vx, vz); }
      p.x = x; p.z = z; p.moving = 0.6;
    });
    void st;
  });
  // Humans are the primary citizens: two of every three walkers are cute humans in varied clothes, the rest robots.
  const CLOTHES = ["#2b4c7e", "#c0392b", "#f2efe9", "#1f1f24", "#3e8e5a", "#d9a441", "#8e5ac8", "#e85d75"];
  return <>{players.map((p, i) => { const ch = i % 3 === 2 ? "robot" : i % 2 ? "girl" : "boy"; return <Suspense key={i} fallback={null}><Avatar player={p} npc character={ch} outfit={ch !== "robot"} clothes={{ top: CLOTHES[i % CLOTHES.length]!, bottom: CLOTHES[(i * 3 + 3) % CLOTHES.length]! }} tint={walkers[i]!.tint} /></Suspense>; })}</>;
}

function Fountain() {
  const jets = useRef<THREE.InstancedMesh>(null);
  const n = 16;
  const m = useMemo(() => new THREE.Matrix4(), []), q = useMemo(() => new THREE.Quaternion(), []), v = useMemo(() => new THREE.Vector3(), []), sc = useMemo(() => new THREE.Vector3(), []);
  useFrame((s) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, h = 1.6 + Math.sin(s.clock.elapsedTime * 2 + i * 0.7) * 0.5; m.compose(v.set(Math.sin(a) * 3.4, 1.25 + h / 2, Math.cos(a) * 3.4), q, sc.set(1, h, 1)); jets.current?.setMatrixAt(i, m); }
    if (jets.current) jets.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={jets} args={[undefined, undefined, n]} frustumCulled={false}><cylinderGeometry args={[0.05, 0.12, 1, 8]} /><meshPhysicalMaterial color="#dff4ff" transparent opacity={0.55} roughness={0} transmission={0.6} /></instancedMesh>;
}

function Hub() {
  return (
    <group position={[HUB.x, 0, HUB.z]}>
      <mesh position={[0, HUB.h / 2, -3]} castShadow receiveShadow><boxGeometry args={[HUB.w, HUB.h, HUB.d - 6]} /><meshPhysicalMaterial color="#a9c6d4" metalness={0.3} roughness={0.08} clearcoat={1} /></mesh>
      <mesh position={[0, HUB.h + 0.4, -3]}><boxGeometry args={[HUB.w + 1, 0.8, HUB.d - 5]} /><meshStandardMaterial color="#1f242b" metalness={0.8} roughness={0.3} /></mesh>
      <Text position={[0, HUB.h - 2, 1.05]} fontSize={1.5} color="#ffffff" letterSpacing={0.1} outlineWidth={0.03} outlineColor="#1a1a1a">CREATOR HUB</Text>
      <Text position={[0, HUB.h - 3.6, 1.05]} fontSize={0.45} color="#ffe0b0">BUILD · PLAY · PUBLISH</Text>
      <mesh position={[0, 2, 1.1]}><torusGeometry args={[1.8, 0.18, 16, 64]} /><meshStandardMaterial color="#ffb547" emissive="#ffb547" emissiveIntensity={2.4} toneMapped={false} /></mesh>
      <mesh position={[0, 2, 1.08]}><circleGeometry args={[1.65, 48]} /><meshBasicMaterial color="#ffb547" transparent opacity={0.35} /></mesh>
    </group>
  );
}

export default function CityScene({ theme, rooms, nfts = [], products = [] }: { theme: Theme; rooms: PortalRoom[]; nfts?: Nft[]; products?: StoreProduct[] }) {
  return (
    <>
      <Ground />
      <Towers theme={theme} />
      <StreetLife theme={theme} />
      <Traffic />
      <Monument />
      <Fountain />
      <Citizens />
      {PLAZA_OBJECTS.map((o) => <RoomObjectMesh key={o.id} obj={o} />)}
      <Text position={[-14, 3.6, 9]} rotation-y={Math.PI / 2} fontSize={0.35} color="#ffffff">CITIZEN LOUNGE</Text>
      <Text position={[14, 3.6, 9]} rotation-y={-Math.PI / 2} fontSize={0.35} color="#ffffff">MEETING POINT</Text>
      {nfts.map((n, i) => { const a = ((i / Math.max(nfts.length - 1, 1)) - 0.5) * Math.PI * 1.1; return <group key={n.url} position={[Math.sin(a) * 24, 2.6, -Math.cos(a) * 24]} rotation-y={-a}><NftDisplay model={n.model} title={n.name} url={n.url} w={2.1} h={2.1} d={2.1} /></group>; })}
      {nfts.length > 0 && <Text position={[0, 5, -24]} fontSize={0.55} color="#e7d5a5">MEMEXCORP · NFT GALLERY</Text>}
      <StoreDisplay products={products} />
      <ShopPortals />
      <Portals rooms={rooms} />
      <Hub />
    </>
  );
}
