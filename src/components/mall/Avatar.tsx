import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import GameAvatar from "@/game/Avatar";
import { useCharacter } from "@/game/character-store";
import { createPlayer } from "@/game/sim";
import { normalizeLook } from "@/game/citizen";
import { useCitizen } from "@/game/profile-api";
import { player } from "./state";

/** The visitor's own XNOVA citizen (robot, boy or girl, with phone outfit colours) driven by the mall controller. */
export function Avatar() {
  const character = useCharacter();
  const look = normalizeLook(useCitizen().data);
  const body = useMemo(() => createPlayer(player.x, player.y, player.z), []);
  useFrame(() => {
    body.x = player.x; body.y = player.y; body.z = player.z;
    body.vy = player.vy; body.grounded = player.y <= 0.02;
    body.heading = player.yaw;
    body.moving = player.speed / 6.5;
  });
  return <GameAvatar character={character} player={body} npc outfit tint={look.robot_color} style={look.robot_style} />;
}
