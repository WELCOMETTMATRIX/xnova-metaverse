import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import { useMemo, useRef, useEffect } from "react";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import boyModel from "@/assets/models/player.glb.asset.json";
import girlModel from "@/assets/models/player-girl.glb.asset.json";
import type { Player } from "./sim";
import { input } from "./input";
import { garmentOf, tintTexel } from "@/components/mall/appearance";
import { useOutfit } from "./outfit-store";
import { measureHead, setHeadAnchor } from "./head-anchor";

function recolor(orig: THREE.Texture, character: "boy" | "girl", top: string | null, bottom: string | null) {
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
    const r = px[i] ?? 0, g = px[i + 1] ?? 0, b = px[i + 2] ?? 0;
    const part = garmentOf(character, r, g, b);
    const hex = part === "top" ? top : part === "bottom" ? bottom : null;
    if (hex) { const [nr, ng, nb] = tintTexel(r, g, b, hex); px[i] = nr; px[i + 1] = ng; px[i + 2] = nb; }
  }
  ctx.putImageData(data, 0, 0);
  const t = new THREE.CanvasTexture(el);
  t.flipY = orig.flipY; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = orig.wrapS; t.wrapT = orig.wrapT;
  t.magFilter = orig.magFilter; t.minFilter = orig.minFilter; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

// Kenney "Mini Characters" (CC0), shared with the HoloMall store: cute and small next to the robot.
const HEIGHT = 1.3;
// XNOVA emotes mapped onto the Mini Characters' own clips.
const EMOTE_CLIP: Record<string, string> = { emote: "emote-yes", dance: "emote-yes", victory: "pick-up", sit: "sit", punch_combo: "attack-melee-right", magic_attack: "interact-right" };
const LOOP = new Set(["idle", "walk", "sprint", "emote-yes"]);

/** Cute human citizen driven by the same Player state as the robot, with idle/walk/sprint/jump clips. */
export default function HumanAvatar({ player, character, hidden = false, npc = false, outfit = !npc, clothes }: { player: Player; character: "boy" | "girl"; hidden?: boolean; npc?: boolean; outfit?: boolean; clothes?: { top: string | null; bottom: string | null }; tint?: string; style?: string }) {
  const root = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(character === "girl" ? girlModel.url : boyModel.url);
  const model = useMemo(() => {
    const m = clone(scene) as THREE.Group;
    m.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      // Own material per citizen so outfit colours never leak into the shared cached model.
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map((m) => m.clone()) : mesh.material.clone();
    });
    const box = new THREE.Box3().setFromObject(m);
    m.scale.setScalar(HEIGHT / Math.max(box.max.y - box.min.y, 0.001));
    return m;
  }, [scene]);
  const head = useMemo(() => measureHead(model), [model]);
  useEffect(() => { setHeadAnchor(player, head); return () => setHeadAnchor(player, null); }, [player, head]);
  const ownTop = useOutfit((o) => (outfit ? o.top : null));
  const ownBottom = useOutfit((o) => (outfit ? o.bottom : null));
  // Remote citizens wear the colours they broadcast; you wear the ones picked on your phone.
  const top = clothes ? clothes.top : ownTop, bottom = clothes ? clothes.bottom : ownBottom;
  const originals = useMemo(() => {
    const list: { mat: THREE.MeshStandardMaterial; map: THREE.Texture }[] = [];
    model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) { std.map.anisotropy = 8; list.push({ mat: std, map: std.map }); }
      }
    });
    return list;
  }, [model]);
  useEffect(() => {
    const made: THREE.Texture[] = [];
    for (const { mat, map } of originals) {
      const t = top || bottom ? recolor(map, character, top, bottom) : null;
      if (t) made.push(t);
      mat.map = t ?? map; mat.needsUpdate = true;
    }
    return () => made.forEach((t) => t.dispose());
  }, [originals, character, top, bottom]);
  const { actions } = useAnimations(animations, model);
  const current = useRef("");
  useEffect(() => {
    current.current = "";
    const idle = actions["idle"];
    if (idle) { idle.reset().play(); current.current = "idle"; }
  }, [actions]);
  useFrame((state) => {
    const g = root.current; if (!g) return;
    g.visible = !hidden && (npc || !input.first);
    g.position.set(player.x, player.y, player.z);
    g.rotation.y = player.heading;
    const loco = !player.grounded && Math.abs(player.vy) > 1.5 ? "jump" : player.moving > 1.3 ? "sprint" : player.moving > 0.12 ? "walk" : "idle";
    const next = loco === "idle" && player.emote ? (EMOTE_CLIP[player.emote] ?? "idle") : loco;
    if (next !== current.current) {
      const from = actions[current.current], to = actions[next];
      if (to) {
        to.reset();
        if (!LOOP.has(next)) { to.setLoop(THREE.LoopOnce, 1); to.clampWhenFinished = true; }
        to.fadeIn(0.18).play(); from?.fadeOut(0.18); current.current = next;
      }
    }
    if (!npc && !g.userData["ready"]) {
      g.userData["ready"] = true;
      state.gl.domElement.closest("[data-world]")?.setAttribute("data-scene-ready", "1");
    }
  });
  return <group ref={root}><primitive object={model} /></group>;
}

// Load both humans up front so switching characters or entering a room never shows an empty frame.
useGLTF.preload(boyModel.url);
useGLTF.preload(girlModel.url);
