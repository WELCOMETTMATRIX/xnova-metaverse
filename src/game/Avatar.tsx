import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Player } from "./sim";
import { input } from "./input";
import type { Character, RobotStyle } from "./citizen";
import HumanAvatar from "./HumanAvatar";
import TransformFx from "./TransformFx";
import HeadGear, { type Gear } from "./Accessories";
import { useOutfit } from "./outfit-store";
import CustomAvatar from "./CustomAvatar";
import { useCustomModel } from "./character-store";
import { createRobotCharacter } from "./robot/character";
import { createRobotAnimations } from "./robot/animations";
import { pickClip, LOOPING_EMOTES } from "./emotes";
import { measureHead, setHeadAnchor } from "./head-anchor";

export const AVATAR_HEIGHT = 1.75;
// The procedural robot stands ~2.2 units tall; scale it to citizen height.
const RIG_SCALE = AVATAR_HEIGHT / 2.2;
let clips: THREE.AnimationClip[] | null = null;
const getClips = () => (clips ??= createRobotAnimations());

function RobotAvatar({ player, hidden = false, tint, npc = false, style = "classic" }: { player: Player; hidden?: boolean; tint?: string; npc?: boolean; style?: RobotStyle }) {
  const root = useRef<THREE.Group>(null);
  const rig = useMemo(() => createRobotCharacter(tint, style), [tint, style]);
  useEffect(() => () => rig.dispose(), [rig]);
  const head = useMemo(() => measureHead(rig.root, RIG_SCALE), [rig]);
  useEffect(() => { setHeadAnchor(player, head); return () => setHeadAnchor(player, null); }, [player, head]);
  const mixer = useMemo(() => new THREE.AnimationMixer(rig.root), [rig]);
  const actions = useMemo(() => new Map(getClips().map((c) => {
    const a = mixer.clipAction(c);
    if (c.name === "jump" || (c.name !== "idle" && c.name !== "walk" && c.name !== "run" && !LOOPING_EMOTES.has(c.name))) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    return [c.name, a] as const;
  })), [mixer]);
  const current = useRef<THREE.AnimationAction | null>(null);
  const elapsed = useRef(0);
  useEffect(() => {
    const idle = actions.get("idle");
    idle?.reset().play();
    current.current = idle ?? null;
    return () => { mixer.stopAllAction(); };
  }, [actions, mixer]);
  useFrame((state, raw) => {
    const dt = Math.min(raw, 0.05), g = root.current;
    if (!g) return;
    g.visible = !hidden && (npc || !input.first);
    g.position.set(player.x, player.y, player.z);
    g.rotation.y = player.heading;
    elapsed.current += dt;
    if (npc && g.position.distanceToSquared(state.camera.position) > 45 * 45) {
      if (elapsed.current < 0.12) return;
    }
    const name = pickClip(player);
    const a = actions.get(name) ?? actions.get("idle");
    if (a && a !== current.current) {
      current.current?.fadeOut(0.2);
      a.reset().fadeIn(0.2).play();
      current.current = a;
    }
    mixer.update(elapsed.current);
    elapsed.current = 0;
    if (!npc && !g.userData["ready"]) {
      g.userData["ready"] = true;
      state.gl.domElement.closest("[data-world]")?.setAttribute("data-scene-ready", "1");
    }
  }, 0);
  return <group ref={root}><group scale={RIG_SCALE}><primitive object={rig.root} /></group></group>;
}

type AvatarProps = { player: Player; hidden?: boolean; tint?: string; npc?: boolean; style?: RobotStyle; character?: Character; outfit?: boolean; clothes?: { top: string | null; bottom: string | null } & Partial<Gear>; model?: string };

/** Citizen body: the procedural robot or a cute human, with a transform burst whenever the character changes. */
export default function Avatar({ character = "boy", outfit, clothes, model, ...props }: AvatarProps) {
  const ownModel = useCustomModel();
  const first = useRef(character);
  const [burst, setBurst] = useState(0);
  useEffect(() => { if (character !== first.current) { first.current = character; setBurst((b) => b + 1); } }, [character]);
  const own = useOutfit();
  const mine = !props.npc || (outfit === true && !clothes);
  const gear: Gear = clothes?.hat ? { hat: clothes.hat, glasses: clothes.glasses ?? "none", hatColor: clothes.hatColor ?? "#1f2430" } : mine ? { hat: own.hat, glasses: own.glasses, hatColor: own.hatColor } : { hat: "none", glasses: clothes?.glasses ?? "none", hatColor: "#1f2430" };
  return (
    <>
      <group><PopIn key={character} player={props.player} animate={burst > 0}>
        {character === "robot" ? <RobotAvatar {...props} /> : character === "custom" ? ((model ?? (mine ? ownModel : null)) ? <CustomAvatar path={(model ?? ownModel)!} player={props.player} hidden={props.hidden ?? false} npc={props.npc ?? false} fallback={<HumanAvatar {...props} character="boy" outfit={false} />} /> : <HumanAvatar {...props} character="boy" outfit={false} />) : <HumanAvatar {...props} character={character} outfit={outfit ?? !props.npc} {...(clothes ? { clothes } : {})} />}
      </PopIn></group>
      <HeadGear player={props.player} character={character} gear={gear} hidden={props.hidden ?? false} npc={props.npc ?? false} />
      {burst > 0 && !props.hidden && <TransformFx key={burst} player={props.player} tint={props.tint} />}
    </>
  );
}

/** Scales the new body up from the player's feet with a springy overshoot and a spin. */
function PopIn({ player, animate, children }: { player: Player; animate: boolean; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const t = useRef(animate ? 0 : 1);
  useFrame((_, dt) => {
    const el = g.current; if (!el) return;
    if (t.current >= 1) { el.scale.setScalar(1); el.position.set(0, 0, 0); return; }
    t.current = Math.min(1, t.current + dt / 0.75);
    const k = t.current, x = k < 0.2 ? 0 : (k - 0.2) / 0.8, c1 = 1.70158, c3 = c1 + 1;
    const s = x === 0 ? 0 : 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    // Scale around the player's feet: shift the group so the pivot sits at the player position.
    el.scale.setScalar(Math.max(0.001, s));
    el.position.set(player.x * (1 - el.scale.x), player.y * (1 - el.scale.y), player.z * (1 - el.scale.z));
  });
  return <group ref={g}>{children}</group>;
}
