import { Text, RoundedBox, Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { footprint, platformOffset, type RoomObject } from "./rooms";
import NftDisplay from "./NftDisplay";
import { FEATURED_MODELS } from "./nft-models";
import { browser } from "./browser-store";
import { Button } from "@/components/ui/button";

type Props = { obj: RoomObject; collected?: boolean; selected?: boolean; editing?: boolean; onPointerDown?: (e: ThreeEvent<PointerEvent>) => void };

function Body({ obj }: { obj: RoomObject }) {
  const { w, h, d, color } = obj;
  switch (obj.type) {
    case "nft":
      return <group position-y={h / 2}><NftDisplay model={obj.model || FEATURED_MODELS[obj.text ?? ""] || ""} title={obj.nftName ?? "3D NFT"} url={obj.text ?? ""} w={w} h={h} d={obj.model ? d : Math.max(d, w)} /></group>;
    case "webview":
      return <group><mesh position-y={h / 2} castShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial color={color} roughness={0.25} metalness={0.6} /></mesh><Text position={[0, h * 0.65, d / 2 + 0.02]} fontSize={0.25} maxWidth={w * 0.9} color="#ffffff">{obj.nftName ?? "WEBVIEW"}</Text><Html position={[0, h * 0.3, d / 2 + 0.03]} center><Button size="sm" variant="secondary" onClick={() => { if (obj.text) browser.openTab(obj.text, obj.nftName ?? "Room webview"); }}>Open app ↗</Button></Html></group>;
    case "floor":
      return <mesh position-y={h / 2} receiveShadow castShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial color={color} roughness={0.55} metalness={0.15} /></mesh>;
    case "wall": case "box":
      return <RoundedBox args={[w, h, d]} radius={Math.min(0.06, d / 3)} position-y={h / 2} castShadow receiveShadow><meshStandardMaterial color={color} roughness={0.7} /></RoundedBox>;
    case "glass":
      return <group><mesh position-y={h / 2}><boxGeometry args={[w, h, d]} /><meshPhysicalMaterial color={color} transmission={0.85} roughness={0.05} thickness={0.2} transparent opacity={0.45} /></mesh><mesh position-y={h - 0.05}><boxGeometry args={[w, 0.1, d * 1.6]} /><meshStandardMaterial color="#2b2f36" metalness={0.8} roughness={0.3} /></mesh></group>;
    case "pillar":
      return <group><mesh position-y={h / 2} castShadow><cylinderGeometry args={[w / 2, w / 2, h, 24]} /><meshStandardMaterial color={color} roughness={0.4} /></mesh><mesh position-y={0.15}><boxGeometry args={[w * 1.3, 0.3, w * 1.3]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh><mesh position-y={h - 0.15}><boxGeometry args={[w * 1.3, 0.3, w * 1.3]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh></group>;
    case "ramp": {
      const shape = new THREE.Shape();
      shape.moveTo(-d / 2, 0); shape.lineTo(d / 2, 0); shape.lineTo(d / 2, h); shape.closePath();
      return <mesh rotation-y={-Math.PI / 2} position-x={w / 2} castShadow receiveShadow><extrudeGeometry args={[shape, { depth: w, bevelEnabled: false }]} /><meshStandardMaterial color={color} roughness={0.7} /></mesh>;
    }
    case "platform":
      return <group><RoundedBox args={[w, h, d]} radius={0.08} position-y={h / 2} castShadow receiveShadow><meshStandardMaterial color={color} roughness={0.35} metalness={0.4} /></RoundedBox><mesh position-y={h + 0.005} rotation-x={-Math.PI / 2}><ringGeometry args={[Math.min(w, d) * 0.3, Math.min(w, d) * 0.34, 32]} /><meshBasicMaterial color="#fff6d6" /></mesh></group>;
    case "tree":
      return <group><mesh position-y={h * 0.2} castShadow><cylinderGeometry args={[0.12, 0.18, h * 0.4, 8]} /><meshStandardMaterial color="#5a4030" roughness={1} /></mesh>{[0.45, 0.65, 0.85].map((t, i) => <mesh key={i} position-y={h * t} castShadow><icosahedronGeometry args={[w * (0.62 - i * 0.12), 1]} /><meshStandardMaterial color={color} roughness={0.9} flatShading /></mesh>)}</group>;
    case "plant":
      return <group><mesh position-y={0.25} castShadow><cylinderGeometry args={[w * 0.35, w * 0.28, 0.5, 16]} /><meshStandardMaterial color="#d8cfc0" roughness={0.6} /></mesh><mesh position-y={0.8} castShadow><icosahedronGeometry args={[w * 0.5, 1]} /><meshStandardMaterial color={color} roughness={0.9} flatShading /></mesh></group>;
    case "lamp":
      return <group><mesh position-y={h / 2} castShadow><cylinderGeometry args={[0.05, 0.08, h, 10]} /><meshStandardMaterial color="#2c3036" metalness={0.8} roughness={0.3} /></mesh><mesh position-y={h}><sphereGeometry args={[0.22, 16, 12]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={3} toneMapped={false} /></mesh><pointLight position-y={h} color={color} intensity={6} distance={9} decay={2} /></group>;
    case "sofa":
      return <group><RoundedBox args={[w, h * 0.5, d]} radius={0.1} position-y={h * 0.25} castShadow><meshStandardMaterial color={color} roughness={0.95} /></RoundedBox><RoundedBox args={[w, h, d * 0.25]} radius={0.1} position={[0, h / 2, -d * 0.38]} castShadow><meshStandardMaterial color={color} roughness={0.95} /></RoundedBox></group>;
    case "screen":
      return <group><mesh position-y={h / 2 + 0.6} castShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial color="#111" metalness={0.6} roughness={0.3} /></mesh><mesh position={[0, h / 2 + 0.6, d / 2 + 0.01]}><planeGeometry args={[w * 0.94, h * 0.9]} /><meshStandardMaterial color={color} emissive="#2a6a8a" emissiveIntensity={0.6} /></mesh><Text position={[0, h / 2 + 0.6, d / 2 + 0.02]} fontSize={h * 0.18} maxWidth={w * 0.85} color="#e8f4ff" textAlign="center">{obj.text ?? ""}</Text></group>;
    case "statue":
      return <group><mesh position-y={0.4} castShadow><boxGeometry args={[w, 0.8, d]} /><meshStandardMaterial color="#e6e1d6" roughness={0.6} /></mesh><mesh position-y={0.8 + (h - 0.8) / 2} castShadow><torusKnotGeometry args={[w * 0.32, w * 0.1, 96, 12]} /><meshStandardMaterial color={color} metalness={1} roughness={0.2} /></mesh></group>;
    default:
      return null;
  }
}

function GameBody({ obj, collected }: { obj: RoomObject; collected: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => { if (ref.current && obj.type === "coin") { ref.current.rotation.y = s.clock.elapsedTime * 2.5; ref.current.position.y = 0.6 + Math.sin(s.clock.elapsedTime * 3) * 0.12; } });
  const { w, h, color } = obj;
  switch (obj.type) {
    case "coin":
      return collected ? null : <group ref={ref}><mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[w / 2, w / 2, 0.12, 28]} /><meshStandardMaterial color={color} metalness={1} roughness={0.2} emissive={color} emissiveIntensity={0.35} /></mesh></group>;
    case "goal":
      return <group><mesh position-y={0.06}><cylinderGeometry args={[w / 2, w / 2, 0.12, 40]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} toneMapped={false} /></mesh><mesh position-y={h / 2}><cylinderGeometry args={[w / 2, w / 2, h, 40, 1, true]} /><meshBasicMaterial color={color} transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} /></mesh><Text position-y={h + 0.4} fontSize={0.4} color="#ffffff">FINISH</Text></group>;
    case "hazard":
      return <mesh position-y={obj.h / 2}><boxGeometry args={[obj.w, obj.h, obj.d]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} toneMapped={false} /></mesh>;
    case "jumppad":
      return <group><mesh position-y={obj.h / 2}><cylinderGeometry args={[w / 2, w / 2, obj.h, 32]} /><meshStandardMaterial color="#2a2d34" metalness={0.7} /></mesh><mesh position-y={obj.h + 0.01} rotation-x={-Math.PI / 2}><circleGeometry args={[w * 0.4, 32]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} toneMapped={false} /></mesh></group>;
    case "checkpoint":
      return <group><mesh position-y={h / 2}><cylinderGeometry args={[0.06, 0.06, h, 8]} /><meshStandardMaterial color="#ddd" /></mesh><mesh position={[0.35, h - 0.3, 0]}><boxGeometry args={[0.6, 0.4, 0.04]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} /></mesh></group>;
    case "spawn":
      return <mesh position-y={0.03} rotation-x={-Math.PI / 2}><ringGeometry args={[w * 0.35, w * 0.5, 40]} /><meshBasicMaterial color={color} transparent opacity={0.8} /></mesh>;
    case "portal":
      return <group><mesh position-y={h / 2}><torusGeometry args={[w / 2, 0.12, 12, 48]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} toneMapped={false} /></mesh><mesh position-y={h / 2}><circleGeometry args={[w / 2 - 0.1, 48]} /><meshBasicMaterial color={color} transparent opacity={0.3} side={THREE.DoubleSide} /></mesh></group>;
    default:
      return null;
  }
}

export default function RoomObjectMesh({ obj, collected = false, selected = false, editing = false, onPointerDown }: Props) {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => { if (ref.current && obj.move && !editing) ref.current.position.x = obj.x + platformOffset(obj, s.clock.elapsedTime); });
  const f = footprint(obj);
  const hidden = !editing && obj.type === "spawn";
  return (
    <group ref={ref} position={[obj.x, obj.y, obj.z]} rotation-y={obj.rot * (Math.PI / 2)} {...(onPointerDown ? { onPointerDown } : {})} visible={!hidden}>
      <Body obj={obj} />
      <GameBody obj={obj} collected={collected} />
      {selected && (
        <mesh position-y={obj.h / 2} rotation-y={-obj.rot * (Math.PI / 2)}>
          <boxGeometry args={[f.w + 0.1, Math.max(obj.h, 0.1) + 0.1, f.d + 0.1]} />
          <meshBasicMaterial color="#ffb547" wireframe />
        </mesh>
      )}
    </group>
  );
}
