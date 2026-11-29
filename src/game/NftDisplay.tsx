import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { browser } from "./browser-store";

const models = new Map<string, Promise<GLTF>>();
function loadModel(url: string) {
  let task = models.get(url);
  if (!task) { task = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url); models.set(url, task); task.catch(() => models.delete(url)); }
  return task;
}
export default function NftDisplay({ model, title, url, w = 2.5, h = 2.5, d = 2.5, preview = false }: { model: string; title: string; url: string; w?: number; h?: number; d?: number; preview?: boolean }) {
  const [object, setObject] = useState<THREE.Group | null>(null);
  const [status, setStatus] = useState(model ? "Loading 3D…" : "No 3D file available");
  const [near, setNear] = useState(preview);
  const [attempt, setAttempt] = useState(0);
  const root = useRef<THREE.Group>(null);
  const position = useRef(new THREE.Vector3());
  const mixer = useRef<THREE.AnimationMixer | null>(null);
  useFrame((state, dt) => {
    if (!near && root.current && root.current.getWorldPosition(position.current).distanceTo(state.camera.position) < 34) setNear(true);
    mixer.current?.update(Math.min(dt, 0.05));
  });
  useEffect(() => {
    let cancelled = false, retryTimer: ReturnType<typeof setTimeout> | undefined;
    setObject(null); setStatus(model ? "Loading 3D…" : "No 3D file available");
    if (model && near) void loadModel(model).then((gltf) => {
      if (cancelled) return;
      const copy = clone(gltf.scene);
      copy.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(copy), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
      const scale = Math.min(w / Math.max(size.x, 0.001), h / Math.max(size.y, 0.001), d / Math.max(size.z, 0.001));
      const normalized = new THREE.Group(); normalized.add(copy);
      copy.position.sub(center); normalized.scale.setScalar(scale);
      // Skinned/rescaled meshes have stale bounds; disable culling so models never vanish at some camera angles.
      copy.traverse((n) => { if (n instanceof THREE.Mesh) { n.castShadow = true; n.receiveShadow = true; n.frustumCulled = false; } });
      const animation = new THREE.AnimationMixer(copy);
      for (const clip of gltf.animations) animation.clipAction(clip).play();
      mixer.current = animation;
      setObject(normalized);
    }).catch(() => {
      if (cancelled) return;
      setStatus("3D file couldn't load — retrying…");
      retryTimer = setTimeout(() => { if (!cancelled) setAttempt((n) => n + 1); }, 6000);
    });
    return () => { cancelled = true; clearTimeout(retryTimer); mixer.current?.stopAllAction(); mixer.current = null; };
  }, [model, near, w, h, d, attempt]);
  return <group ref={root} onClick={(e) => { e.stopPropagation(); if (!preview && url) browser.openTab(url, title); }}>
    {object ? <primitive object={object} userData={{ nftModel: model }} dispose={null} /> : <Text fontSize={0.15} maxWidth={w} textAlign="center">{status}</Text>}
    {!preview && <Text position={[0, -h / 2 - 0.22, 0]} fontSize={0.12} maxWidth={w} textAlign="center" outlineWidth={0.01} outlineColor="black">{title}</Text>}
  </group>;
}