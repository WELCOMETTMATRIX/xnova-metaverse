import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import { useMemo, useRef, useEffect } from "react";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import boyModel from "@/assets/models/player.glb.asset.json";
import girlModel from "@/assets/models/player-girl.glb.asset.json";
import type { Player } from "./sim";
import { input } from "./input";

// Kenney "Mini Characters" (CC0), shared with the HoloMall store: cute and small next to the robot.
const HEIGHT = 1.3;
// XNOVA emotes mapped onto the Mini Characters' own clips.
const EMOTE_CLIP: Record<string, string> = { emote: "emote-yes", dance: "emote-yes", victory: "pick-up", sit: "sit", punch_combo: "attack-melee-right", magic_attack: "interact-right" };
const LOOP = new Set(["idle", "walk", "sprint", "emote-yes"]);

/** Cute human citizen driven by the same Player state as the robot, with idle/walk/sprint/jump clips. */
export default function HumanAvatar({ player, character, hidden = false, npc = false }: { player: Player; character: "boy" | "girl"; hidden?: boolean; npc?: boolean; tint?: string; style?: string }) {
  const root = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(character === "girl" ? girlModel.url : boyModel.url);
  const model = useMemo(() => {
    const m = clone(scene) as THREE.Group;
    m.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.frustumCulled = false;
    });
    const box = new THREE.Box3().setFromObject(m);
    m.scale.setScalar(HEIGHT / Math.max(box.max.y - box.min.y, 0.001));
    return m;
  }, [scene]);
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

useGLTF.preload(boyModel.url);
useGLTF.preload(girlModel.url);
