import { useFrame, useLoader } from "@react-three/fiber";
import { Html, useTexture } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import fbx from "@/assets/models/city/helpbot.fbx.asset.json";
import diffuse from "@/assets/models/city/helpbot_diffuse.jpg.asset.json";
import normal from "@/assets/models/city/helpbot_Normal.jpg.asset.json";
import rough from "@/assets/models/city/helpbot_Roughness.jpg.asset.json";
import ao from "@/assets/models/city/helpbot_AO.jpg.asset.json";
import emission from "@/assets/models/city/helpbot_emission.jpg.asset.json";
import { HELP_BOT } from "./city";
import type { Player } from "./sim";

const HEIGHT = 1.7;

/** The uploaded help robot: PBR textured, plays its own animation, turns to face the player and waves when close. */
export default function HelpBot({ player, near }: { player: Player; near: boolean }) {
  const model = useLoader(FBXLoader, fbx.url, (l) => {
    // The FBX names its textures by local path; point those requests at the uploaded diffuse so nothing 404s.
    const m = new THREE.LoadingManager(); m.setURLModifier((u) => (/\.(png|jpe?g|tga|tif)$/i.test(u) ? diffuse.url : u)); l.manager = m;
  });
  const tex = useTexture([diffuse.url, normal.url, rough.url, ao.url, emission.url]) as [THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture];
  const [map, nrm, rgh, occ, emi] = tex;
  const obj = useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace; emi.colorSpace = THREE.SRGBColorSpace;
    for (const t of [map, nrm, rgh, occ, emi]) t.anisotropy = 8;
    const mat = new THREE.MeshStandardMaterial({ map, normalMap: nrm, roughnessMap: rgh, aoMap: occ, emissiveMap: emi, emissive: new THREE.Color("#7fe0ff"), emissiveIntensity: 1.4, metalness: 0.55, roughness: 1 });
    model.traverse((o) => { const mesh = o as THREE.Mesh; if (mesh.isMesh) { mesh.material = mat; mesh.castShadow = true; mesh.receiveShadow = true; } });
    const box = new THREE.Box3().setFromObject(model), h = box.max.y - box.min.y || 1;
    const g = new THREE.Group(); g.add(model);
    model.scale.multiplyScalar(HEIGHT / h);
    const b2 = new THREE.Box3().setFromObject(g); const c = b2.getCenter(new THREE.Vector3());
    model.position.set(model.position.x - c.x, model.position.y - b2.min.y, model.position.z - c.z);
    return g;
  }, [model, map, nrm, rgh, occ, emi]);
  const mixer = useMemo(() => new THREE.AnimationMixer(model), [model]);
  useEffect(() => { const clip = model.animations[0]; if (clip) mixer.clipAction(clip).play(); return () => { mixer.stopAllAction(); }; }, [model, mixer]);
  const root = useRef<THREE.Group>(null);
  useFrame((s, dt) => {
    mixer.update(Math.min(dt, 0.05));
    const g = root.current; if (!g) return;
    const want = Math.atan2(player.x - HELP_BOT.x, player.z - HELP_BOT.z);
    let d = want - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    g.rotation.y += d * Math.min(1, dt * 3);
    g.position.y = Math.sin(s.clock.elapsedTime * 1.6) * 0.04;
  });
  return <group position={[HELP_BOT.x, 0, HELP_BOT.z]}>
    <group ref={root}><primitive object={obj} /></group>
    <mesh rotation-x={-Math.PI / 2} position-y={0.02}><ringGeometry args={[0.55, 0.7, 48]} /><meshStandardMaterial color="#5ec8ff" emissive="#5ec8ff" emissiveIntensity={2} toneMapped={false} transparent opacity={0.8} /></mesh>
    {!near && <Html center position-y={HEIGHT + 0.35} distanceFactor={10} zIndexRange={[20, 10]}><div className="pointer-events-none whitespace-nowrap rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-cyan-200">💬 NOVA · Help</div></Html>}
  </group>;
}
