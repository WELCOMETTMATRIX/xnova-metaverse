import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const JOINTS = new Set(["pelvis", "torso", "head", "shoulderL", "shoulderR", "forearmL", "forearmR", "hipL", "hipR", "shinL", "shinR", "handL", "handR", "magicOrb"]);
/** Combine static details by material without combining independently animated joints. */
export function batchRig(root: THREE.Group) {
  root.updateMatrixWorld(true);
  const buckets = new Map<THREE.Object3D, Map<THREE.Material, THREE.BufferGeometry[]>>();
  const remove: THREE.Mesh[] = [];
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || Array.isArray(node.material)) return;
    let joint: THREE.Object3D = node.parent ?? root;
    while (joint.parent && joint !== root && !JOINTS.has(joint.name)) joint = joint.parent;
    let materials = buckets.get(joint);
    if (!materials) { materials = new Map(); buckets.set(joint, materials); }
    let parts = materials.get(node.material);
    if (!parts) { parts = []; materials.set(node.material, parts); }
    const geometry = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    geometry.applyMatrix4(new THREE.Matrix4().copy(joint.matrixWorld).invert().multiply(node.matrixWorld));
    parts.push(geometry); remove.push(node);
  });
  for (const [joint, materials] of buckets) for (const [material, parts] of materials) {
    const geometry = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    if (!geometry) throw new Error("Robot detail geometry is incompatible");
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    joint.add(mesh);
  }
  for (const node of remove) { node.removeFromParent(); node.geometry.dispose(); }
}