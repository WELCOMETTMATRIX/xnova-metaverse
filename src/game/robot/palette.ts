import * as THREE from "three";
import type { RobotStyle } from "../citizen";

/** Character colors from the citizen's chosen tint; nova uses rose-gold trim and pink lights. */
export function robotPalette(tint = "#5ec8ff", style: RobotStyle = "classic") {
  const shell = new THREE.Color(tint);
  const deep = shell.clone().offsetHSL(0.01, 0, -0.1);
  const nova = style === "nova";
  return {
    shell, deep,
    trim: new THREE.Color(nova ? "#f0b7c4" : style === "scout" ? "#c7d8cf" : style === "luxe" ? "#f4d685" : "#e4c27a"),
    joint: new THREE.Color("#262433"),
    glass: new THREE.Color("#18152a"),
    light: new THREE.Color(nova ? "#ff9fdc" : style === "scout" ? "#a7f4b3" : style === "luxe" ? "#fff2bf" : "#7ff3ff"),
  };
}
