import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

/** Walk-in doors to the shopping districts on the south side of Nova Plaza (no collision: you walk through them). */
export const SHOP_DOORS = [
  { id: "mall", x: -10, z: 24, title: "HOLOMALL", sub: "MEMEX CORP FLAGSHIP", color: "#e7c77a" },
  { id: "boutique", x: 10, z: 24, title: "BOUTIQUE", sub: "OPEN YOUR OWN STORE", color: "#f1e2bd" },
] as const;
export type ShopId = (typeof SHOP_DOORS)[number]["id"];

function Door({ x, z, title, sub, color }: { x: number; z: number; title: string; sub: string; color: string }) {
  const ring = useRef<THREE.Mesh>(null);
  const veil = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (ring.current) ring.current.rotation.z = t * 0.6;
    if (veil.current) (veil.current.material as THREE.MeshBasicMaterial).opacity = 0.22 + Math.sin(t * 2) * 0.06;
  });
  // Face the plaza centre so the sign reads from the spawn point.
  const yaw = Math.atan2(-x, -z);
  return (
    <group position={[x, 0, z]} rotation-y={yaw}>
      {[-1.9, 1.9].map((px) => (
        <mesh key={px} position={[px, 2.1, 0]} castShadow><boxGeometry args={[0.35, 4.2, 0.35]} /><meshStandardMaterial color="#141416" metalness={0.9} roughness={0.25} /></mesh>
      ))}
      <mesh position={[0, 4.35, 0]} castShadow><boxGeometry args={[4.5, 0.4, 0.45]} /><meshStandardMaterial color={color} metalness={1} roughness={0.22} emissive={color} emissiveIntensity={0.25} /></mesh>
      <mesh ref={veil} position={[0, 2.1, 0]}><planeGeometry args={[3.45, 4.1]} /><meshBasicMaterial color={color} transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position={[0, 0.03, 0]}><ringGeometry args={[1.9, 2.15, 6]} /><meshBasicMaterial color={color} transparent opacity={0.8} toneMapped={false} /></mesh>
      <Text position={[0, 5.2, 0]} fontSize={0.62} letterSpacing={0.18} color={color} outlineWidth={0.02} outlineColor="#000">{title}</Text>
      <Text position={[0, 4.75, 0.25]} fontSize={0.2} letterSpacing={0.25} color="#ffffff">{sub}</Text>
    </group>
  );
}

export default function ShopPortals() {
  return <>{SHOP_DOORS.map((d) => <Door key={d.id} {...d} />)}</>;
}
