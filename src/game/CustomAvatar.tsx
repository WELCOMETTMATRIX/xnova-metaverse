import { useFrame, useLoader } from "@react-three/fiber";
import { useQuery } from "@tanstack/react-query";
import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { supabase } from "@/integrations/supabase/client";
import type { Player } from "./sim";
import { input } from "./input";
import { measureHead, setHeadAnchor } from "./head-anchor";

const HEIGHT = 1.6;
/** Signed (private bucket) URL for an uploaded character model, cached ~50 min. */
export function useModelUrl(path: string | undefined) {
  return useQuery({
    queryKey: ["citizen-model", path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("citizen-models").createSignedUrl(path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

const pick = (clips: THREE.AnimationClip[], re: RegExp) => clips.find((c) => re.test(c.name));

function Body({ url, fbx, player, hidden, npc }: { url: string; fbx: boolean; player: Player; hidden: boolean; npc: boolean }) {
  const src = useLoader(fbx ? FBXLoader : GLTFLoader, url, (l) => { if (l instanceof GLTFLoader) l.setMeshoptDecoder(MeshoptDecoder); }) as THREE.Group | { scene: THREE.Group; animations: THREE.AnimationClip[] };
  const { scene, animations } = "scene" in src ? src : { scene: src, animations: src.animations };
  const model = useMemo(() => {
    const m = clone(scene) as THREE.Group;
    m.traverse((o) => { const mesh = o as THREE.Mesh; if (mesh.isMesh) { mesh.castShadow = true; mesh.frustumCulled = false; } });
    m.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m);
    const h = Math.max(box.max.y - box.min.y, 0.001);
    m.scale.setScalar(HEIGHT / h);
    m.position.y = -box.min.y * (HEIGHT / h);
    return m;
  }, [scene]);
  const head = useMemo(() => measureHead(model), [model]);
  useEffect(() => { setHeadAnchor(player, head); return () => setHeadAnchor(player, null); }, [player, head]);
  const mixer = useMemo(() => new THREE.AnimationMixer(model), [model]);
  const clips = useMemo(() => ({ idle: pick(animations, /idle|stand/i) ?? animations[0], walk: pick(animations, /walk/i), run: pick(animations, /run|sprint/i) }), [animations]);
  const cur = useRef<THREE.AnimationAction | null>(null);
  useEffect(() => () => { mixer.stopAllAction(); }, [mixer]);
  const root = useRef<THREE.Group>(null);
  useFrame((state, dt) => {
    const g = root.current; if (!g) return;
    g.visible = !hidden && (npc || !input.first);
    g.position.set(player.x, player.y, player.z);
    g.rotation.y = player.heading;
    const clip = player.moving > 1.3 ? (clips.run ?? clips.walk) : player.moving > 0.12 ? (clips.walk ?? clips.run) : clips.idle;
    const next = clip ? mixer.clipAction(clip) : null;
    if (next && next !== cur.current) { cur.current?.fadeOut(0.2); next.reset().fadeIn(0.2).play(); cur.current = next; }
    mixer.update(Math.min(dt, 0.05));
    if (!npc && !g.userData["ready"]) { g.userData["ready"] = true; state.gl.domElement.closest("[data-world]")?.setAttribute("data-scene-ready", "1"); }
  });
  return <group ref={root}><primitive object={model} /></group>;
}

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** A citizen's own uploaded GLB/FBX. Falls back to `fallback` while loading or if the file can't be read. */
export default function CustomAvatar({ path, player, hidden = false, npc = false, fallback }: { path: string; player: Player; hidden?: boolean; npc?: boolean; fallback: ReactNode }) {
  const url = useModelUrl(path);
  if (!url.data) return <>{fallback}</>;
  return <Guard key={url.data} fallback={fallback}><Suspense fallback={fallback}><Body url={url.data} fbx={/\.fbx$/i.test(path)} player={player} hidden={hidden} npc={npc} /></Suspense></Guard>;
}
