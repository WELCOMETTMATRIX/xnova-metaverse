import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";
import boyModel from "@/assets/models/player.glb.asset.json";
import girlModel from "@/assets/models/player-girl.glb.asset.json";
import { garmentOf, tintTexel, useAppearance, type Character } from "./appearance";
import { player } from "./state";

// Kenney "Mini Characters" models (CC0): cute, small, rigged with idle/walk/sprint/jump clips.
const HEIGHT = 1.25; // world units — deliberately small next to the 2m-scale mall
const SPRINT_SPEED = 9;

function recolorTexture(orig: THREE.Texture, character: Character, top: string | null, bottom: string | null) {
  const img = orig.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap | undefined;
  if (!img || !("width" in img) || !img.width) return null;
  const el = document.createElement("canvas");
  el.width = img.width; el.height = img.height;
  const ctx = el.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, el.width, el.height);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    if ((px[i + 3] ?? 0) < 10) continue;
    const r = px[i] ?? 0, g = px[i + 1] ?? 0, b = px[i + 2] ?? 0;
    const part = garmentOf(character, r, g, b);
    const hex = part === "top" ? top : part === "bottom" ? bottom : null;
    if (hex) {
      const [nr, ng, nb] = tintTexel(r, g, b, hex);
      px[i] = nr; px[i + 1] = ng; px[i + 2] = nb;
    }
  }
  ctx.putImageData(data, 0, 0);
  const t = new THREE.CanvasTexture(el);
  t.flipY = orig.flipY;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = orig.wrapS; t.wrapT = orig.wrapT;
  t.magFilter = orig.magFilter; t.minFilter = orig.minFilter;
  t.needsUpdate = true;
  return t;
}

function AvatarModel({ character, top, bottom }: { character: Character; top: string | null; bottom: string | null }) {
  const root = useRef<THREE.Group>(null);
  const url = character === "girl" ? girlModel.url : boyModel.url;
  const { scene, animations } = useGLTF(url);

  const model = useMemo(() => {
    const m = SkeletonUtils.clone(scene) as THREE.Group;
    m.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // Clone materials so outfit customization never mutates the cached GLTF scene.
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((mat) => mat.clone());
      } else if (mesh.material) {
        mesh.material = mesh.material.clone();
      }
    });
    const box = new THREE.Box3().setFromObject(m);
    m.scale.setScalar(HEIGHT / Math.max(box.max.y - box.min.y, 0.001));
    return m;
  }, [scene]);

  // Snapshot original texture maps once per cloned model so switching colors always starts clean.
  const originals = useMemo(() => {
    const list: { mat: THREE.MeshStandardMaterial; map: THREE.Texture }[] = [];
    model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        if (std && std.map) {
          std.roughness = Math.max(std.roughness ?? 0.6, 0.62);
          list.push({ mat: std, map: std.map });
        }
      }
    });
    return list;
  }, [model]);

  useEffect(() => {
    const created: THREE.Texture[] = [];
    for (const { mat, map } of originals) {
      if (!top && !bottom) {
        mat.map = map;
      } else {
        const tinted = recolorTexture(map, character, top, bottom);
        if (tinted) { created.push(tinted); mat.map = tinted; }
      }
      mat.needsUpdate = true;
    }
    return () => { created.forEach((t) => t.dispose()); };
  }, [originals, character, top, bottom]);

  const { actions } = useAnimations(animations, model);
  const current = useRef<string>("");

  useEffect(() => {
    current.current = "";
    const idle = actions["idle"];
    if (idle) { idle.reset().play(); current.current = "idle"; }
  }, [actions]);

  useFrame(() => {
    if (!root.current) return;
    root.current.position.set(player.x, player.y, player.z);
    root.current.rotation.y = player.yaw;
    const air = player.y > 0.05;
    const next = air ? "jump" : player.speed > SPRINT_SPEED ? "sprint" : player.speed > 0.4 ? "walk" : "idle";
    if (next !== current.current) {
      const from = actions[current.current], to = actions[next];
      if (to) { to.reset().fadeIn(0.18).play(); from?.fadeOut(0.18); current.current = next; }
    }
  });

  return (
    <group ref={root}>
      <primitive object={model} />
    </group>
  );
}

export function Avatar() {
  const character = useAppearance((s) => s.character);
  const top = useAppearance((s) => s.top);
  const bottom = useAppearance((s) => s.bottom);
  return <AvatarModel key={character} character={character} top={top} bottom={bottom} />;
}

useGLTF.preload(boyModel.url);
useGLTF.preload(girlModel.url);
