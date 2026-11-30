import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { Player } from "./sim";
import { input } from "./input";
import { useOutfit } from "./outfit-store";

const SKIN_TONES = { boy: "#d7a47d", girl: "#e5b99b" };
const HAIR_TONES = { boy: "#39251f", girl: "#7c3d2c" };
const DEFAULT_TOP = { boy: "#3975a8", girl: "#a94f71" };
const DEFAULT_BOTTOM = "#344054";

/** Procedural human citizen, so avatars do not depend on remote GLB assets. */
export default function HumanAvatar({
  player,
  character,
  hidden = false,
  npc = false,
  outfit = !npc,
  clothes,
}: {
  player: Player;
  character: "boy" | "girl";
  hidden?: boolean;
  npc?: boolean;
  outfit?: boolean;
  clothes?: { top: string | null; bottom: string | null };
  tint?: string;
  style?: string;
}) {
  const root = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const ownTop = useOutfit((o) => (outfit ? o.top : null));
  const ownBottom = useOutfit((o) => (outfit ? o.bottom : null));
  const top = clothes ? clothes.top : ownTop;
  const bottom = clothes ? clothes.bottom : ownBottom;
  const topColor = top ?? DEFAULT_TOP[character];
  const bottomColor = bottom ?? DEFAULT_BOTTOM;
  const skinColor = SKIN_TONES[character];
  const hairColor = HAIR_TONES[character];

  useFrame((state) => {
    const group = root.current;
    if (!group) return;
    group.visible = !hidden && (npc || !input.first);
    group.position.set(player.x, player.y, player.z);
    group.rotation.y = player.heading;

    const walking = player.grounded && player.moving > 0.12;
    const stride = walking
      ? Math.sin(state.clock.elapsedTime * Math.min(player.moving, 7)) * 0.65
      : 0;
    if (leftArm.current) leftArm.current.rotation.x = stride * 0.7;
    if (rightArm.current) rightArm.current.rotation.x = -stride * 0.7;
    if (leftLeg.current) leftLeg.current.rotation.x = -stride;
    if (rightLeg.current) rightLeg.current.rotation.x = stride;

    if (!npc && !group.userData["ready"]) {
      group.userData["ready"] = true;
      state.gl.domElement.closest("[data-world]")?.setAttribute("data-scene-ready", "1");
    }
  });

  return (
    <group ref={root}>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.22, 0.42, 5, 10]} />
        <meshStandardMaterial color={topColor} roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.16, 16, 12]} />
        <meshStandardMaterial color={skinColor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.3, -0.015]} castShadow>
        <sphereGeometry args={[0.17, 16, 10]} />
        <meshStandardMaterial color={hairColor} roughness={0.94} />
      </mesh>
      <mesh position={[0, 1.17, 0.145]} castShadow>
        <sphereGeometry args={[0.105, 12, 8]} />
        <meshStandardMaterial color={skinColor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.43, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.3, 0.23, 0.2]} />
        <meshStandardMaterial color={bottomColor} roughness={0.86} />
      </mesh>
      {[leftArm, rightArm].map((arm, index) => (
        <group key={index} ref={arm} position={[index === 0 ? -0.29 : 0.29, 0.89, 0]}>
          <mesh position-y={-0.2} castShadow receiveShadow>
            <capsuleGeometry args={[0.075, 0.3, 4, 8]} />
            <meshStandardMaterial color={topColor} roughness={0.84} />
          </mesh>
          <mesh position-y={-0.4} castShadow>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshStandardMaterial color={skinColor} roughness={0.9} />
          </mesh>
        </group>
      ))}
      {[leftLeg, rightLeg].map((leg, index) => (
        <group key={index} ref={leg} position={[index === 0 ? -0.11 : 0.11, 0.36, 0]}>
          <mesh position-y={-0.17} castShadow receiveShadow>
            <capsuleGeometry args={[0.085, 0.28, 4, 8]} />
            <meshStandardMaterial color={bottomColor} roughness={0.88} />
          </mesh>
          <mesh position={[0, -0.34, 0.04]} castShadow>
            <boxGeometry args={[0.14, 0.09, 0.24]} />
            <meshStandardMaterial color="#252932" roughness={0.72} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
