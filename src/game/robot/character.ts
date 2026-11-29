import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { robotPalette } from "./palette";
import type { RobotStyle } from "../citizen";
import { batchRig } from "./batch-rig";

export interface RobotRig {
  root: THREE.Group;
  dispose: () => void;
}

function createMaterials(tint?: string, style?: RobotStyle) {
  const p = robotPalette(tint, style);
  const armor = (color: THREE.Color) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.32, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.1 });
  return {
    cyanArmor: armor(p.shell), cyanDeep: armor(p.deep),
    goldTrim: new THREE.MeshStandardMaterial({ color: p.trim, metalness: 0.72, roughness: 0.27 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: p.joint, metalness: 0.5, roughness: 0.3 }),
    eyeGlass: new THREE.MeshPhysicalMaterial({ color: p.glass, metalness: 0.28, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1.5 }),
    cyanGlow: new THREE.MeshStandardMaterial({ color: p.light, emissive: p.light, emissiveIntensity: 1.2, roughness: 0.22 }),
    magicCore: new THREE.MeshStandardMaterial({ color: p.light, emissive: p.light, emissiveIntensity: 2, transparent: true, opacity: 0.92 }),
  };
}
type Materials = ReturnType<typeof createMaterials>;

function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, position: [number, number, number] = [0, 0, 0]) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(...position);
  object.castShadow = object.receiveShadow = true;
  parent.add(object);
  return object;
}
function box(w: number, h: number, d: number, radius = 0.025) {
  return new RoundedBoxGeometry(w, h, d, 3, radius);
}
function ring(parent: THREE.Object3D, radius: number, tube: number, material: THREE.Material, position: [number, number, number], axis: "x" | "y" | "z" = "z") {
  const object = mesh(parent, new THREE.TorusGeometry(radius, tube, 12, 32), material, position);
  if (axis === "y") object.rotation.x = Math.PI / 2;
  if (axis === "x") object.rotation.y = Math.PI / 2;
  return object;
}
// Smooth elliptical shells: continuous surfaces rather than intersecting boxes.
function shell(points: Array<[number, number]>, depthRatio: number) {
  const geometry = new THREE.LatheGeometry(points.map(([radius, y]) => new THREE.Vector2(radius, y)), 36);
  geometry.scale(1, 1, depthRatio);
  return geometry;
}
function band(parent: THREE.Object3D, radius: number, y: number, height: number, ratio: number, m: THREE.Material) {
  return mesh(parent, shell([[radius - 0.018, y - height / 2], [radius, y - height / 2 + 0.012], [radius + 0.003, y + height / 2 - 0.012], [radius - 0.012, y + height / 2]], ratio), m);
}
function rivet(parent: THREE.Object3D, x: number, y: number, z: number, m: Materials) {
  mesh(parent, new THREE.CylinderGeometry(0.028, 0.028, 0.015, 20), m.darkMetal, [x, y, z]).rotation.x = Math.PI / 2;
  const screw = mesh(parent, new THREE.SphereGeometry(0.022, 16, 12), m.cyanGlow, [x, y, z + 0.009]);
  screw.scale.z = 0.4;
}
function buildEye(side: -1 | 1, m: Materials) {
  const group = new THREE.Group();
  group.name = side < 0 ? "eyeL" : "eyeR";
  group.position.set(side * 0.37, 0.07, 0.445);
  group.rotation.y = side * 0.12;
  mesh(group, new THREE.CylinderGeometry(0.276, 0.286, 0.13, 32), m.darkMetal, [0, 0, 0]).rotation.x = Math.PI / 2;
  ring(group, 0.273, 0.025, m.goldTrim, [0, 0, 0.073]);
  ring(group, 0.25, 0.012, m.darkMetal, [0, 0, 0.095]);
  const dome = mesh(group, new THREE.SphereGeometry(0.252, 28, 18), m.eyeGlass, [0, 0, 0.055]);
  dome.scale.z = 0.74;
  // Pupil sits on the exterior of the convex lens, never hidden inside it.
  mesh(group, box(0.084, 0.094, 0.013, 0.018), m.cyanGlow, [-side * 0.012, -0.07, 0.237]);
  const arc = mesh(group, new THREE.TorusGeometry(0.198, 0.009, 8, 40, Math.PI * 0.48), m.cyanGlow, [0, 0, 0.184]);
  arc.rotation.z = side < 0 ? Math.PI * 0.9 : -Math.PI * 0.3;
  return group;
}

function buildArm(side: -1 | 1, m: Materials) {
  const tag = side < 0 ? "L" : "R";
  const shoulder = new THREE.Group(); shoulder.name = `shoulder${tag}`;
  shoulder.position.set(side * 0.44, 0.37, 0);
  mesh(shoulder, new THREE.SphereGeometry(0.115, 16, 12), m.darkMetal);
  const casing = mesh(shoulder, new THREE.CylinderGeometry(0.123, 0.123, 0.125, 24), m.goldTrim, [side * 0.07, 0, 0]);
  casing.rotation.z = Math.PI / 2;
  ring(shoulder, 0.077, 0.015, m.darkMetal, [side * 0.143, 0, 0], "x");
  const cap = mesh(shoulder, new THREE.SphereGeometry(0.066, 24, 20), m.cyanGlow, [side * 0.15, 0, 0]); cap.scale.x = 0.32;
  const upper = new THREE.Group(); upper.name = `upperArm${tag}`; shoulder.add(upper);
  mesh(upper, new THREE.CylinderGeometry(0.052, 0.057, 0.26, 32), m.cyanArmor, [side * 0.045, -0.15, 0]).rotation.z = side * 0.3;
  const elbowPos: [number, number, number] = [side * 0.09, -0.29, 0];
  mesh(upper, new THREE.SphereGeometry(0.076, 16, 12), m.darkMetal, elbowPos);
  ring(upper, 0.07, 0.012, m.cyanArmor, [side * 0.09, -0.29, 0.044]);
  const forearm = new THREE.Group(); forearm.name = `forearm${tag}`; forearm.position.set(...elbowPos); upper.add(forearm);
  mesh(forearm, new THREE.CylinderGeometry(0.075, 0.102, 0.15, 40), m.cyanArmor, [0, -0.087, 0]);
  const gauntlet = new THREE.Group(); gauntlet.name = `hand${tag}`; gauntlet.position.set(side * 0.1, -0.17, 0.035); gauntlet.rotation.z = side * 0.18; forearm.add(gauntlet);
  // Rounded cartoon hand: soft palm, armored back plate, three chubby curled fingers and a thumb, sized to clear the torso.
  band(gauntlet, 0.088, -0.02, 0.05, 0.9, m.goldTrim);
  const palm = mesh(gauntlet, new THREE.SphereGeometry(0.1, 24, 18), m.darkMetal, [0, -0.115, 0]); palm.scale.set(1, 0.92, 0.78);
  const back = mesh(gauntlet, new THREE.SphereGeometry(0.1, 24, 18, 0, Math.PI * 2, 0, Math.PI / 2), m.cyanArmor, [0, -0.11, -0.012]); back.rotation.x = -Math.PI / 2; back.scale.set(1.04, 0.86, 0.96);
  mesh(gauntlet, new THREE.SphereGeometry(0.022, 12, 10), m.cyanGlow, [0, -0.1, -0.085]);
  for (const x of [-0.055, 0, 0.055]) {
    const finger = new THREE.Group(); finger.position.set(x, -0.19, 0.02); finger.rotation.x = 0.45; gauntlet.add(finger);
    mesh(finger, new THREE.CapsuleGeometry(0.03, 0.045, 6, 14), m.cyanArmor, [0, -0.035, 0]);
    mesh(finger, new THREE.SphereGeometry(0.031, 14, 10), m.goldTrim, [0, -0.072, 0.004]);
  }
  const thumb = new THREE.Group(); thumb.position.set(-side * 0.09, -0.12, 0.04); thumb.rotation.set(0.3, 0, side * 0.75); gauntlet.add(thumb);
  mesh(thumb, new THREE.CapsuleGeometry(0.03, 0.035, 6, 14), m.cyanArmor, [0, -0.03, 0]);
  mesh(thumb, new THREE.SphereGeometry(0.031, 14, 10), m.goldTrim, [0, -0.062, 0]);
  return shoulder;
}
function buildLeg(side: -1 | 1, m: Materials) {
  const tag = side < 0 ? "L" : "R";
  const hip = new THREE.Group(); hip.name = `hip${tag}`; hip.position.set(side * 0.2, -0.02, 0);
  const thigh = new THREE.Group(); thigh.name = `thigh${tag}`; hip.add(thigh);
  mesh(thigh, new THREE.CylinderGeometry(0.047, 0.052, 0.23, 32), m.cyanDeep, [0, -0.12, 0]);
  mesh(thigh, new THREE.CylinderGeometry(0.04, 0.04, 0.17, 24), m.goldTrim, [0, -0.12, -0.036]);
  mesh(thigh, new THREE.SphereGeometry(0.077, 16, 12), m.darkMetal, [0, -0.25, 0]);
  ring(thigh, 0.059, 0.014, m.cyanArmor, [side * 0.052, -0.25, 0], "x");
  const shin = new THREE.Group(); shin.name = `shin${tag}`; shin.position.y = -0.25; thigh.add(shin);
  mesh(shin, shell([[0.078, -0.025], [0.1, -0.05], [0.133, -0.18], [0.139, -0.25], [0.12, -0.285]], 0.95), m.cyanArmor);
  mesh(shin, box(0.096, 0.1, 0.035, 0.016), m.darkMetal, [0, -0.21, 0.119]);
  mesh(shin, box(0.086, 0.025, 0.028, 0.009), m.cyanGlow, [0, -0.27, 0.133]);
  const foot = new THREE.Group(); foot.name = `foot${tag}`; foot.position.set(0, -0.32, 0.02); shin.add(foot);
  mesh(foot, box(0.295, 0.078, 0.405, 0.028), m.darkMetal, [0, -0.035, 0.064]);
  mesh(foot, box(0.278, 0.12, 0.31, 0.044), m.goldTrim, [0, 0.017, 0.093]);
  mesh(foot, box(0.19, 0.073, 0.15, 0.025), m.cyanDeep, [0, 0.084, -0.004]);
  mesh(foot, box(0.106, 0.023, 0.012, 0.006), m.cyanGlow, [0, -0.002, 0.251]);
  return hip;
}
export function createRobotCharacter(tint?: string, style: RobotStyle = "classic"): RobotRig {
  const m = createMaterials(tint, style), root = new THREE.Group(); root.name = "AURA_01_Robot";
  const pelvis = new THREE.Group(); pelvis.name = "pelvis"; pelvis.position.y = 0.66; root.add(pelvis);
  mesh(pelvis, shell([[0.21, -0.035], [0.32, 0.005], [0.343, 0.06], [0.335, 0.12]], 0.8), m.darkMetal);
  band(pelvis, 0.354, 0.09, 0.075, 0.81, m.goldTrim);
  mesh(pelvis, box(0.19, 0.045, 0.03, 0.012), m.darkMetal, [0, 0.072, 0.285]);
  mesh(pelvis, box(0.118, 0.016, 0.017, 0.005), m.cyanGlow, [0, 0.074, 0.305]);
  for (const side of [-1, 1] as const) {
    ring(pelvis, 0.065, 0.017, m.goldTrim, [side * 0.336, 0.079, 0], "x");
    ring(pelvis, 0.043, 0.012, m.cyanGlow, [side * 0.352, 0.079, 0], "x");
  }
  const torso = new THREE.Group(); torso.name = "torso"; torso.position.y = 0.14; pelvis.add(torso);
  mesh(torso, shell([[0.325, 0], [0.337, 0.025], [0.333, 0.1], [0.302, 0.3], [0.266, 0.435], [0.235, 0.49]], 0.8), m.cyanArmor);
  // Layered front service panel and fine panel seams.
  const panelShape = new THREE.Shape();
  panelShape.moveTo(-0.13, 0.04); panelShape.lineTo(0.13, 0.04); panelShape.quadraticCurveTo(0.17, 0.04, 0.164, 0.1);
  panelShape.lineTo(0.133, 0.35); panelShape.quadraticCurveTo(0.13, 0.38, 0.1, 0.38); panelShape.lineTo(-0.1, 0.38);
  panelShape.quadraticCurveTo(-0.13, 0.38, -0.133, 0.35); panelShape.lineTo(-0.164, 0.1); panelShape.quadraticCurveTo(-0.17, 0.04, -0.13, 0.04);
  const panel = mesh(torso, new THREE.ExtrudeGeometry(panelShape, { depth: 0.009, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 16 }), m.cyanDeep, [0, 0, 0.253]);
  panel.rotation.x = -0.11;
  mesh(torso, box(0.145, 0.022, 0.017, 0.006), m.cyanGlow, [0, 0.027, 0.28]);
  ring(torso, 0.232, 0.03, m.goldTrim, [0, 0.486, 0], "y");
  const neck = new THREE.Group(); neck.name = "neck"; neck.position.y = 0.52; torso.add(neck);
  mesh(neck, new THREE.CylinderGeometry(0.12, 0.135, 0.13, 24), m.darkMetal, [0, 0.04, 0]);
  ring(neck, 0.126, 0.013, m.cyanGlow, [0, 0.066, 0], "y");
  const head = new THREE.Group(); head.name = "head"; head.position.y = 0.43; head.scale.set(0.72, 1.02, 0.74); neck.add(head);
  mesh(head, shell([[0, -0.365], [0.53, -0.365], [0.67, -0.34], [0.741, -0.28], [0.763, -0.19], [0.766, 0.13], [0.749, 0.29], [0.704, 0.38], [0.62, 0.45], [0.5, 0.515], [0.34, 0.56], [0.15, 0.585], [0, 0.59]], 0.665), m.cyanArmor);
  band(head, 0.768, 0.17, 0.087, 0.67, m.goldTrim);
  band(head, 0.75, -0.258, 0.09, 0.679, m.goldTrim);
  mesh(head, shell([[0, -0.385], [0.55, -0.385], [0.664, -0.35], [0.704, -0.318]], 0.67), m.darkMetal);
  for (const x of [-0.66, -0.42, 0, 0.42, 0.66]) {
    const front = 0.515 * Math.sqrt(1 - (x / 0.77) ** 2);
    rivet(head, x, 0.17, front, m);
    rivet(head, x, -0.258, front - 0.008, m);
  }
  const forehead = mesh(head, box(0.51, 0.092, 0.048, 0.025), m.darkMetal, [0, 0.387, 0.446]); forehead.rotation.x = -0.42;
  const status = mesh(head, box(0.25, 0.021, 0.014, 0.01), m.cyanGlow, [0, 0.387, 0.474]); status.rotation.x = -0.42;
  for (const side of [-1, 1] as const) {
    const ear = mesh(head, new THREE.CylinderGeometry(0.12, 0.133, 0.095, 24), m.darkMetal, [side * 0.765, 0.005, 0]); ear.rotation.z = Math.PI / 2;
    ring(head, 0.094, 0.014, m.goldTrim, [side * 0.819, 0.005, 0], "x");
    const earLight = mesh(head, new THREE.SphereGeometry(0.074, 16, 12), m.cyanGlow, [side * 0.825, 0.005, 0]); earLight.scale.x = 0.3;
    const topInset = mesh(head, box(0.14, 0.055, 0.15, 0.018), m.darkMetal, [side * 0.57, 0.395, 0.21]); topInset.rotation.z = -side * 0.45;
  }
  head.add(buildEye(-1, m), buildEye(1, m));
  torso.add(buildArm(-1, m), buildArm(1, m)); pelvis.add(buildLeg(-1, m), buildLeg(1, m));
  if (style === "nova") {
    // Cute variant: a bow on the head and soft blush lights under the eyes.
    const bow = new THREE.Group(); bow.position.set(0.32, 0.6, 0.12); bow.rotation.z = -0.3; head.add(bow);
    for (const side of [-1, 1]) { const lobe = mesh(bow, new THREE.ConeGeometry(0.11, 0.2, 16), m.cyanGlow, [side * 0.1, 0, 0]); lobe.rotation.z = side * Math.PI / 2; }
    mesh(bow, new THREE.SphereGeometry(0.05, 12, 10), m.goldTrim);
    for (const side of [-1, 1]) { const blush = mesh(head, new THREE.CircleGeometry(0.07, 16), m.cyanGlow, [side * 0.4, -0.2, 0.505]); blush.scale.y = 0.55; }
  }
  if (style === "scout") {
    mesh(head, box(0.18, 0.09, 0.2, 0.02), m.darkMetal, [0, 0.59, 0]);
    mesh(head, new THREE.CylinderGeometry(0.02, 0.025, 0.19, 8), m.goldTrim, [0, 0.7, 0]);
    mesh(head, new THREE.SphereGeometry(0.04, 12, 8), m.cyanGlow, [0, 0.82, 0]);
  }
  if (style === "luxe") {
    for (const x of [-0.22, 0, 0.22]) mesh(head, box(0.07, x === 0 ? 0.13 : 0.09, 0.09, 0.018), m.goldTrim, [x, 0.6, 0]);
  }
  const magic = new THREE.Group(); magic.name = "magicOrb"; magic.position.set(0, 1.35, 0.85); magic.scale.setScalar(0.0001); root.add(magic);
  mesh(magic, new THREE.SphereGeometry(0.24, 16, 12), m.magicCore);
  ring(magic, 0.36, 0.022, m.cyanGlow, [0, 0, 0]).rotation.x = Math.PI / 3;
  ring(magic, 0.44, 0.016, m.cyanGlow, [0, 0, 0]).rotation.y = Math.PI / 3;
  batchRig(root);
  const dispose = () => { root.traverse(object => { if (object instanceof THREE.Mesh) object.geometry.dispose(); }); Object.values(m).forEach(material => material.dispose()); };
  return { root, dispose };
}
