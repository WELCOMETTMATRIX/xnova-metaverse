import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Character } from "./citizen";
import type { Player } from "./sim";
import { input } from "./input";
import { getHeadAnchor } from "./head-anchor";
import type { GlassesId, HatId } from "./accessories";

export type Gear = { hat: HatId; glasses: GlassesId; hatColor: string };

// Fallback fit when a body has no measurable head yet (unit head: radius 1, top y=1, face z=1).
const FALLBACK: Record<Character, { y: number; s: number }> = {
  boy: { y: 1.0, s: 0.3 }, girl: { y: 1.0, s: 0.3 }, robot: { y: 1.45, s: 0.3 }, custom: { y: 1.5, s: 0.15 },
};

const _q = new THREE.Quaternion(), _p = new THREE.Vector3();
const GOLD = new THREE.MeshPhysicalMaterial({ color: "#e8b923", metalness: 1, roughness: 0.22, clearcoat: 0.6 });

function Hat({ id, color }: { id: HatId; color: string }) {
  const cloth = useMemo(() => new THREE.MeshPhysicalMaterial({ color, roughness: 0.8, sheen: 1, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#fff"), 0.4) }), [color]);
  useEffect(() => () => cloth.dispose(), [cloth]);
  const metal = GOLD;
  if (id === "cap") return <group><mesh material={cloth} position-y={0.12} scale={[1.06, 0.82, 1.06]} castShadow><sphereGeometry args={[1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    <mesh material={cloth} position={[0, 0.16, 0.95]} rotation-x={0.12} scale={[0.85, 1, 0.7]}><cylinderGeometry args={[0.8, 0.8, 0.06, 48, 1, false, -Math.PI / 2, Math.PI]} /></mesh>
    <mesh material={cloth} position-y={0.95}><sphereGeometry args={[0.1, 16, 12]} /></mesh>
    <mesh position-y={0.14} rotation-x={Math.PI / 2}><torusGeometry args={[1.05, 0.035, 8, 72]} /><meshStandardMaterial color="#ffffff" roughness={0.6} /></mesh></group>;
  if (id === "beanie") return <group><mesh material={cloth} position-y={0.1} scale={[1.08, 0.95, 1.08]} castShadow><sphereGeometry args={[1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    <mesh material={cloth} position-y={0.14} rotation-x={Math.PI / 2}><torusGeometry args={[1.07, 0.13, 20, 72]} /></mesh>
    <mesh material={cloth} position-y={1.1}><icosahedronGeometry args={[0.24, 2]} /></mesh></group>;
  if (id === "tophat") return <group position-y={0.72}><mesh material={cloth} castShadow><cylinderGeometry args={[1.35, 1.35, 0.07, 40]} /></mesh>
    <mesh material={cloth} position-y={0.7} castShadow><cylinderGeometry args={[0.78, 0.72, 1.4, 40]} /></mesh>
    <mesh position-y={0.15}><cylinderGeometry args={[0.735, 0.735, 0.22, 40]} /><meshStandardMaterial color="#b0122b" roughness={0.5} /></mesh></group>;
  if (id === "cowboy") return <group position-y={0.62}><mesh material={cloth} scale={[1, 0.25, 1]} castShadow><torusGeometry args={[1.25, 0.45, 20, 72]} /></mesh>
    <mesh material={cloth} rotation-x={Math.PI / 2} position-y={0.02}><circleGeometry args={[1.25, 40]} /></mesh>
    <mesh material={cloth} position-y={0.45} scale={[0.85, 0.75, 0.95]} castShadow><sphereGeometry args={[1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    <mesh position-y={0.5} rotation-x={Math.PI / 2}><torusGeometry args={[0.86, 0.06, 10, 72]} /><meshStandardMaterial color="#3b2412" roughness={0.5} /></mesh></group>;
  if (id === "crown") return <group position-y={0.78}><mesh material={metal} castShadow><cylinderGeometry args={[0.7, 0.68, 0.32, 64, 1, true]} /></mesh>
    {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <group key={i}><mesh material={metal} position={[Math.sin(a) * 0.69, 0.33, Math.cos(a) * 0.69]}><coneGeometry args={[0.11, 0.34, 16]} /></mesh>
      <mesh position={[Math.sin(a) * 0.72, 0.02, Math.cos(a) * 0.72]}><octahedronGeometry args={[0.08]} /><meshPhysicalMaterial color={i % 2 ? "#e0115f" : "#1e90ff"} transmission={0.6} roughness={0} emissive={i % 2 ? "#e0115f" : "#1e90ff"} emissiveIntensity={0.4} /></mesh></group>; })}</group>;
  if (id === "party") return <group position={[0.2, 0.9, 0]} rotation-z={-0.25}><mesh castShadow position-y={0.55}><coneGeometry args={[0.45, 1.1, 32]} /><meshStandardMaterial color={color} roughness={0.4} /></mesh>
    <mesh position-y={1.12}><icosahedronGeometry args={[0.15, 2]} /><meshStandardMaterial color="#fff" emissive="#ffd84a" emissiveIntensity={0.6} /></mesh></group>;
  if (id === "halo") return <Halo />;
  return null;
}

function Halo() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((s) => { if (ref.current) ref.current.position.y = 1.45 + Math.sin(s.clock.elapsedTime * 2) * 0.06; });
  return <mesh ref={ref} rotation-x={Math.PI / 2}><torusGeometry args={[0.7, 0.07, 12, 48]} /><meshStandardMaterial color="#fff6c8" emissive="#ffd84a" emissiveIntensity={2.5} toneMapped={false} /></mesh>;
}

function Glasses({ id }: { id: GlassesId }) {
  if (id === "none") return null;
  const frame = id === "heart" ? "#ff4fa3" : id === "round" ? "#c8a24a" : "#111";
  const lens = id === "shades" ? "#0b0b10" : id === "heart" ? "#ff8ac4" : "#bfe6ff";
  const temples = <>{[-1, 1].map((s) => <mesh key={s} position={[s * 0.98, 0, 0.55]}><boxGeometry args={[0.05, 0.06, 0.9]} /><meshStandardMaterial color={frame} metalness={0.6} roughness={0.3} /></mesh>)}</>;
  if (id === "visor") return <group position-y={0.02}><mesh><cylinderGeometry args={[1.06, 1.06, 0.32, 40, 1, true, -1.2, 2.4]} /><meshPhysicalMaterial color="#38f6ff" emissive="#16c8ff" emissiveIntensity={1.6} transparent opacity={0.75} side={THREE.DoubleSide} roughness={0} toneMapped={false} /></mesh></group>;
  return <group position={[0, 0.02, 1.02]}>
    {[-1, 1].map((s) => <group key={s} position-x={s * 0.4}>
      {id === "heart" ? <mesh scale={0.3} position={[0, -0.1, -0.03]}><extrudeGeometry args={[heart, { depth: 0.2, bevelEnabled: false }]} /><meshPhysicalMaterial color={lens} transparent opacity={0.8} roughness={0.1} /></mesh> : <>
        <mesh><torusGeometry args={[0.28, 0.045, 10, 32]} /><meshStandardMaterial color={frame} metalness={0.8} roughness={0.25} /></mesh>
        <mesh scale={[1, id === "shades" ? 0.85 : 1, 1]}><circleGeometry args={[0.27, 32]} /><meshPhysicalMaterial color={lens} transparent opacity={id === "shades" ? 0.95 : 0.25} roughness={0} metalness={id === "shades" ? 0.6 : 0} /></mesh></>}
    </group>)}
    <mesh position-y={0.05}><boxGeometry args={[0.24, 0.05, 0.05]} /><meshStandardMaterial color={frame} metalness={0.6} roughness={0.3} /></mesh>
    <group position-z={-1.02}>{temples}</group>
  </group>;
}

const heart = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.3); s.bezierCurveTo(0.9, 0.4, 0.4, 1.1, 0, 0.6); s.bezierCurveTo(-0.4, 1.1, -0.9, 0.4, 0, -0.3); return s; })();

/** Gear that follows the measured head (position, tilt and size), so hats and glasses fit every body. */
export default function HeadGear({ player, character, gear, hidden = false, npc = false }: { player: Player; character: Character; gear: Gear; hidden?: boolean; npc?: boolean }) {
  const root = useRef<THREE.Group>(null), hat = useRef<THREE.Group>(null), eyes = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = root.current; if (!g) return;
    g.visible = !hidden && (npc || !input.first);
    if (!g.visible) return;
    const a = getHeadAnchor(player);
    if (a && a.bone.parent) {
      _p.copy(a.center); a.bone.localToWorld(_p);
      g.parent?.worldToLocal(_p);
      g.position.copy(_p);
      a.bone.getWorldQuaternion(_q).multiply(a.offsetQ);
      g.quaternion.copy(_q);
      const s = a.radius * 1.08;
      g.scale.setScalar(1);
      hat.current?.scale.setScalar(s); hat.current?.position.set(0, a.top - s * 0.9, 0);
      eyes.current?.scale.setScalar(a.radius); eyes.current?.position.set(0, -a.top * 0.12, a.front - a.radius);
    } else {
      const f = FALLBACK[character];
      g.position.set(player.x, player.y + f.y, player.z); g.rotation.set(0, player.heading, 0);
      hat.current?.scale.setScalar(f.s); hat.current?.position.set(0, 0, 0);
      eyes.current?.scale.setScalar(f.s); eyes.current?.position.set(0, -0.03, 0);
    }
  });
  if (gear.hat === "none" && gear.glasses === "none") return null;
  return <group ref={root} visible={false}>
    <group ref={hat}><Hat id={gear.hat} color={gear.hatColor} /></group>
    <group ref={eyes}><Glasses id={gear.glasses} /></group>
  </group>;
}
