import { Suspense, useMemo, useRef } from "react";
import type * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import Avatar from "../Avatar";
import { useCharacter } from "../character-store";
import { useCitizen } from "../profile-api";
import { normalizeLook } from "../citizen";
import { createPlayer } from "../sim";
import { avatar } from "./world";

/** The visitor walks the Infinity gallery as their own XNOVA citizen. */
export function Character() {
  const character = useCharacter();
  const profile = useCitizen();
  const look = normalizeLook(profile.data);
  const body = useMemo(() => createPlayer(0, 0, 0), []);
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.visible = avatar.visible;
    body.x = avatar.x; body.z = avatar.z;
    body.heading = avatar.yaw + Math.PI;
    body.moving = avatar.moving ? 1 : 0;
  });
  return <Suspense fallback={null}><group ref={g}><Avatar character={character} player={body} tint={look.robot_color} style={look.robot_style} /></group></Suspense>;
}
