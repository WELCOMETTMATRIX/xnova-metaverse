import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { HELP_BOT } from "./city";
import type { Player } from "./sim";

const HEIGHT = 1.7;

export default function HelpBot({ player, near }: { player: Player; near: boolean }) {
  const root = useRef<Group>(null);
  const wavingArm = useRef<Group>(null);

  useFrame((state, delta) => {
    const bot = root.current;
    if (!bot) return;

    const target = Math.atan2(player.x - HELP_BOT.x, player.z - HELP_BOT.z);
    const difference = Math.atan2(
      Math.sin(target - bot.rotation.y),
      Math.cos(target - bot.rotation.y),
    );
    bot.rotation.y += difference * Math.min(1, delta * 3);
    bot.position.y = Math.sin(state.clock.elapsedTime * 1.6) * 0.04;

    if (wavingArm.current) {
      const waveSpeed = near ? 5 : 2;
      wavingArm.current.rotation.z = 0.35 + Math.sin(state.clock.elapsedTime * waveSpeed) * 0.35;
    }
  });

  return (
    <group position={[HELP_BOT.x, 0, HELP_BOT.z]}>
      <group ref={root}>
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.28, 0.38, 8, 16]} />
          <meshStandardMaterial color="#d9e3e9" metalness={0.62} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.78, 0.255]}>
          <boxGeometry args={[0.25, 0.16, 0.025]} />
          <meshStandardMaterial color="#263e50" metalness={0.42} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.79, 0.275]}>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshStandardMaterial color="#72e6ff" emissive="#39d8ff" emissiveIntensity={2.4} />
        </mesh>
        <mesh position={[0, 1.35, 0]} castShadow receiveShadow scale={[1.08, 0.92, 0.9]}>
          <sphereGeometry args={[0.32, 24, 18]} />
          <meshStandardMaterial color="#e6edf1" metalness={0.56} roughness={0.28} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.12, 1.36, 0.27]}>
            <sphereGeometry args={[0.052, 12, 12]} />
            <meshStandardMaterial color="#8af1ff" emissive="#38d7ff" emissiveIntensity={3} />
          </mesh>
        ))}
        <mesh position={[0, 1.68, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.035, 0.16, 10]} />
          <meshStandardMaterial color="#91a5b1" metalness={0.65} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.78, 0]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color="#70e5ff" emissive="#40dfff" emissiveIntensity={2.5} />
        </mesh>
        {[-1, 1].map((side) => (
          <group
            key={side}
            ref={side === -1 ? wavingArm : null}
            position={[side * 0.37, 1.02, 0]}
            rotation-z={side === 1 ? -0.35 : 0.25}
          >
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.085, 0.25, 6, 10]} />
              <meshStandardMaterial color="#b9cbd4" metalness={0.62} roughness={0.34} />
            </mesh>
            <mesh position={[0, -0.4, 0]} castShadow>
              <sphereGeometry args={[0.11, 12, 12]} />
              <meshStandardMaterial color="#7ce5ff" metalness={0.45} roughness={0.3} />
            </mesh>
          </group>
        ))}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.13, 0.25, 0]} castShadow>
            <capsuleGeometry args={[0.09, 0.28, 6, 10]} />
            <meshStandardMaterial color="#93a8b3" metalness={0.58} roughness={0.36} />
          </mesh>
        ))}
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
        <ringGeometry args={[0.55, 0.7, 48]} />
        <meshStandardMaterial
          color="#5ec8ff"
          emissive="#5ec8ff"
          emissiveIntensity={2}
          toneMapped={false}
          transparent
          opacity={0.8}
        />
      </mesh>
      {!near && (
        <Html center position-y={HEIGHT + 0.35} distanceFactor={10} zIndexRange={[20, 10]}>
          <div className="pointer-events-none whitespace-nowrap rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-cyan-200">
            NOVA · Help
          </div>
        </Html>
      )}
    </group>
  );
}
