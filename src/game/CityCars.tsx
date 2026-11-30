import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import sedan from "@/assets/models/city/sedan_avalon.glb.asset.json";
import suv from "@/assets/models/city/suv_xt4.glb.asset.json";
import { CAR_LEN, DRIVE_LOOP, PARKED_CARS } from "./city";

const URLS = [sedan.url, suv.url] as const;

/** Normalised clone of the uploaded car: length CAR_LEN, wheels on the ground, original paint and textures. */
function useCar(model: 0 | 1) {
  const { scene } = useGLTF(URLS[model]);
  return useMemo(() => {
    const m = scene.clone(true);
    const box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3());
    const long = Math.max(size.x, size.z), s = CAR_LEN / long;
    const inner = new THREE.Group(); inner.add(m);
    if (size.x > size.z) m.rotation.y = Math.PI / 2;
    m.scale.setScalar(s);
    const b2 = new THREE.Box3().setFromObject(inner), c = b2.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -b2.min.y, -c.z);
    m.traverse((o) => {
      const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
      mesh.castShadow = true; mesh.receiveShadow = true;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat) mat.envMapIntensity = 1.3;
    });
    return inner;
  }, [scene]);
}

function ParkedCar({ x, z, rot, model }: { x: number; z: number; rot: number; model: 0 | 1 }) {
  const car = useCar(model);
  return <primitive object={car} position={[x, 0, z]} rotation-y={rot} />;
}

/** A car driving the avenue loop around the plaza; `offset` is its start distance along the loop. */
function DrivingCar({ model, offset, speed }: { model: 0 | 1; offset: number; speed: number }) {
  const car = useCar(model);
  const g = useRef<THREE.Group>(null), d = useRef(offset);
  const L = DRIVE_LOOP, lane = L - 2.6, per = lane * 8;
  useFrame((_, dt) => {
    d.current = (d.current + Math.min(dt, 0.05) * speed) % per;
    const t = d.current, side = Math.floor(t / (lane * 2)), u = (t % (lane * 2)) - lane;
    const pos: [number, number, number] = side === 0 ? [u, 0, lane] : side === 1 ? [lane, 0, -u] : side === 2 ? [-u, 0, -lane] : [-lane, 0, u];
    const head = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][side] ?? 0;
    g.current?.position.set(...pos);
    if (g.current) g.current.rotation.y = head;
  });
  return <group ref={g}><primitive object={car} />
    {[-0.65, 0.65].map((x) => <pointLight key={x} position={[x, 0.7, CAR_LEN / 2 + 0.3]} color="#fff3d6" intensity={6} distance={9} />)}</group>;
}

export default function CityCars() {
  return <group>
    {PARKED_CARS.map((c, i) => <ParkedCar key={i} {...c} />)}
    <DrivingCar model={0} offset={0} speed={9} />
    <DrivingCar model={1} offset={140} speed={8} />
    <DrivingCar model={0} offset={300} speed={10} />
    <DrivingCar model={1} offset={420} speed={8.5} />
  </group>;
}

useGLTF.preload(sedan.url);
useGLTF.preload(suv.url);
