import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import plantModel from "@/assets/models/pottedPlant.glb.asset.json";
import sofaModel from "@/assets/models/loungeSofaLong.glb.asset.json";
import lampModel from "@/assets/models/lampRoundFloor.glb.asset.json";
import { STORE } from "./layout";
import { Bonsai } from "./LuxuryProps";

// Kenney Furniture Kit (CC0) props, normalized to a target height in world units.
function useProp(url: string, height: number) {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const s = height / Math.max(box.max.y - box.min.y, 0.001);
    const c = box.getCenter(new THREE.Vector3());
    return { scene, s, offset: [-c.x * s, -box.min.y * s, -c.z * s] as [number, number, number] };
  }, [scene, height]);
}

type Finish = "sofa" | "lamp" | "plant";

function Prop({ p, position, rotation = 0, finish }: { p: ReturnType<typeof useProp>; position: [number, number, number]; rotation?: number; finish: Finish }) {
  const obj = useMemo(() => {
    const o = p.scene.clone(true);
    o.traverse((m) => {
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const orig = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (!orig) return;
      const mat = orig.clone();
      const name = (mesh.name + " " + (mat.name ?? "")).toLowerCase();
      if (finish === "sofa") {
        // Deep warm charcoal velvet & satin brass frame to match the luxury atelier palette
        if (name.includes("wood") || name.includes("metal")) { mat.color.set("#b99558"); mat.metalness = 0.85; mat.roughness = 0.25; }
        else { mat.color.set("#282423"); mat.roughness = 0.82; mat.metalness = 0.05; }
      } else if (finish === "lamp") {
        if (name.includes("shade") || name.includes("lamp")) { mat.color.set("#f3e6cf"); mat.emissive.set("#ffd99e"); mat.emissiveIntensity = 0.7; mat.roughness = 0.5; }
        else { mat.color.set("#c9a45c"); mat.metalness = 0.95; mat.roughness = 0.22; }
      } else if (finish === "plant") {
        if (name.includes("pot") || name.includes("vase")) { mat.color.set("#111012"); mat.roughness = 0.16; mat.metalness = 0.2; }
        else { mat.color.multiplyScalar(0.75); mat.roughness = 0.78; }
      }
      mesh.material = mat;
    });
    return o;
  }, [p.scene, finish]);
  return (
    <group position={position} rotation-y={rotation}>
      <primitive object={obj} scale={p.s} position={p.offset} />
    </group>
  );
}

export function Decor() {
  const plant = useProp(plantModel.url, 2.2);
  const sofa = useProp(sofaModel.url, 1.1);
  const lamp = useProp(lampModel.url, 2.6);
  const ring = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2 + Math.PI / 8);
  return (
    <group>
      {ring.map((a, i) => {
        const r = 14, x = Math.cos(a) * r, z = Math.sin(a) * r;
        // Keep the grand promenade to the Flagship Gallery clear
        if (z < -8 && Math.abs(x) < 8) return null;
        return i % 2 === 0
          ? <Prop key={i} p={sofa} position={[x, 0, z]} rotation={-a - Math.PI / 2} finish="sofa" />
          : <group key={i}><Prop p={plant} position={[x, 0, z]} finish="plant" /><Prop p={lamp} position={[x * 1.16, 0, z * 1.16]} finish="lamp" /></group>;
      })}
      {Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2 + Math.PI / 12).map((a, i) => {
        const x = Math.cos(a) * 41, z = Math.sin(a) * 41;
        if (z < -30 && Math.abs(x) < 14) return null;
        return <Prop key={`p${i}`} p={plant} position={[x, 0, z]} finish="plant" />;
      })}
      {/* Sculptural bonsai trees framing the Flagship Gallery portal and focal terrace */}
      <Bonsai position={[-STORE.doorHalf - 2.6, 0, STORE.maxZ + 3.2]} scale={1.05} />
      <Bonsai position={[STORE.doorHalf + 2.6, 0, STORE.maxZ + 3.2]} scale={1.05} />
      <Bonsai position={[-10.5, 0, STORE.minZ + 3.4]} scale={1.1} />
      <Bonsai position={[10.5, 0, STORE.minZ + 3.4]} scale={1.1} />
    </group>
  );
}

useGLTF.preload(plantModel.url);
useGLTF.preload(sofaModel.url);
useGLTF.preload(lampModel.url);
