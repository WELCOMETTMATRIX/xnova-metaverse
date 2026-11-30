import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { CAR_LEN, CAR_WID, DRIVE_LOOP, PARKED_CARS } from "./city";

const PAINT = ["#aebdcc", "#354b63"] as const;

function CarModel({ model }: { model: 0 | 1 }) {
  const suv = model === 1;
  const bodyHeight = suv ? 0.58 : 0.48;
  const cabinHeight = suv ? 1.12 : 0.98;
  const cabinLength = suv ? 2.25 : 1.85;
  const paint = PAINT[model];

  return (
    <group>
      <mesh position={[0, bodyHeight, 0]} castShadow receiveShadow>
        <boxGeometry args={[CAR_WID * 0.88, suv ? 0.58 : 0.48, CAR_LEN]} />
        <meshStandardMaterial color={paint} metalness={0.56} roughness={0.3} />
      </mesh>
      <mesh position={[0, cabinHeight, suv ? -0.05 : -0.18]} castShadow receiveShadow>
        <boxGeometry args={[suv ? 1.48 : 1.42, suv ? 0.62 : 0.54, cabinLength]} />
        <meshStandardMaterial color="#263a4d" metalness={0.38} roughness={0.24} />
      </mesh>
      <mesh position={[0, cabinHeight + (suv ? 0.32 : 0.27), suv ? -0.05 : -0.18]} castShadow>
        <boxGeometry args={[suv ? 1.5 : 1.44, 0.08, cabinLength * 0.88]} />
        <meshStandardMaterial color={paint} metalness={0.56} roughness={0.28} />
      </mesh>
      <mesh position={[0, bodyHeight - 0.1, CAR_LEN / 2 - 0.04]}>
        <boxGeometry args={[CAR_WID * 0.72, 0.14, 0.12]} />
        <meshStandardMaterial color="#282d33" metalness={0.25} roughness={0.55} />
      </mesh>
      <mesh position={[0, bodyHeight - 0.1, -CAR_LEN / 2 + 0.04]}>
        <boxGeometry args={[CAR_WID * 0.72, 0.14, 0.12]} />
        <meshStandardMaterial color="#282d33" metalness={0.25} roughness={0.55} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          {[-1, 1].map((axle) => (
            <group
              key={axle}
              position={[side * (CAR_WID * 0.43), 0.34, axle * 1.45]}
              rotation-z={Math.PI / 2}
            >
              <mesh castShadow>
                <cylinderGeometry args={[0.31, 0.31, 0.16, 16]} />
                <meshStandardMaterial color="#1c2025" roughness={0.92} />
              </mesh>
              <mesh position={[0, side * 0.085, 0]}>
                <cylinderGeometry args={[0.17, 0.17, 0.025, 12]} />
                <meshStandardMaterial color="#a7b0b8" metalness={0.85} roughness={0.24} />
              </mesh>
            </group>
          ))}
          <mesh position={[side * (CAR_WID * 0.44), cabinHeight - 0.02, suv ? -0.05 : -0.18]}>
            <boxGeometry args={[0.035, suv ? 0.42 : 0.36, cabinLength * 0.78]} />
            <meshStandardMaterial color="#668499" metalness={0.25} roughness={0.25} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.55, bodyHeight + 0.08, CAR_LEN / 2 - 0.08]}>
            <boxGeometry args={[0.42, 0.18, 0.06]} />
            <meshStandardMaterial
              color="#fff1c2"
              emissive="#f6d68a"
              emissiveIntensity={0.8}
              roughness={0.24}
            />
          </mesh>
          <mesh position={[side * 0.55, bodyHeight + 0.08, -CAR_LEN / 2 + 0.08]}>
            <boxGeometry args={[0.38, 0.16, 0.06]} />
            <meshStandardMaterial
              color="#a9323a"
              emissive="#5b1118"
              emissiveIntensity={0.25}
              roughness={0.35}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ParkedCar({ x, z, rot, model }: { x: number; z: number; rot: number; model: 0 | 1 }) {
  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      <CarModel model={model} />
    </group>
  );
}

/** A car driving the avenue loop around the plaza; `offset` is its start distance along the loop. */
function DrivingCar({ model, offset, speed }: { model: 0 | 1; offset: number; speed: number }) {
  const group = useRef<THREE.Group>(null);
  const distance = useRef(offset);
  const laneLength = DRIVE_LOOP - 2.6;
  const loopLength = laneLength * 8;

  useFrame((_, delta) => {
    distance.current = (distance.current + Math.min(delta, 0.05) * speed) % loopLength;
    const segment = Math.floor(distance.current / (laneLength * 2));
    const along = (distance.current % (laneLength * 2)) - laneLength;
    const position: [number, number, number] =
      segment === 0
        ? [along, 0, laneLength]
        : segment === 1
          ? [laneLength, 0, -along]
          : segment === 2
            ? [-along, 0, -laneLength]
            : [-laneLength, 0, along];
    const heading = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][segment] ?? 0;
    group.current?.position.set(...position);
    if (group.current) group.current.rotation.y = heading;
  });

  return (
    <group ref={group}>
      <CarModel model={model} />
      {[-0.65, 0.65].map((x) => (
        <pointLight
          key={x}
          position={[x, 0.7, CAR_LEN / 2 + 0.3]}
          color="#fff3d6"
          intensity={6}
          distance={9}
        />
      ))}
    </group>
  );
}

export default function CityCars() {
  return (
    <group>
      {PARKED_CARS.map((c, i) => (
        <ParkedCar key={i} {...c} />
      ))}
      <DrivingCar model={0} offset={0} speed={9} />
      <DrivingCar model={1} offset={140} speed={8} />
      <DrivingCar model={0} offset={300} speed={10} />
      <DrivingCar model={1} offset={420} speed={8.5} />
    </group>
  );
}
