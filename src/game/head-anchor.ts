import * as THREE from "three";
import type { Player } from "./sim";

/** Where a body's head is, measured once from its real geometry so gear fits any model (robot, humans, uploads). */
export type HeadAnchor = { bone: THREE.Object3D; center: THREE.Vector3; offsetQ: THREE.Quaternion; radius: number; top: number; front: number };

const anchors = new WeakMap<Player, HeadAnchor>();
export const setHeadAnchor = (p: Player, a: HeadAnchor | null) => { if (a) anchors.set(p, a); else anchors.delete(p); };
export const getHeadAnchor = (p: Player) => anchors.get(p);

const HEAD = /head/i;
export function findHeadBone(root: THREE.Object3D): THREE.Object3D | null {
  let best: THREE.Object3D | null = null;
  root.traverse((o) => { if (!best && HEAD.test(o.name) && !/top|end|nub/i.test(o.name)) best = o; });
  return best;
}

/** Measure the head in the bind pose. `root` must be un-animated and its matrices current. */
export function measureHead(root: THREE.Object3D, extraScale = 1): HeadAnchor | null {
  const bone = findHeadBone(root);
  if (!bone) return null;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh || !m.skeleton) return;
    const j = m.skeleton.bones.indexOf(bone as THREE.Bone);
    if (j < 0) return;
    const pos = m.geometry.attributes["position"], si = m.geometry.attributes["skinIndex"], sw = m.geometry.attributes["skinWeight"];
    if (!pos || !si || !sw) return;
    for (let i = 0; i < pos.count; i++) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === j) w += sw.getComponent(i, k);
      if (w < 0.5) continue;
      m.getVertexPosition(i, v); m.localToWorld(v); box.expandByPoint(v);
    }
  });
  if (box.isEmpty()) box.setFromObject(bone);
  if (box.isEmpty()) return null;
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  box.applyMatrix4(inv); // into root space
  const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const rootScale = root.getWorldScale(new THREE.Vector3()).x * extraScale;
  const worldMid = mid.clone().applyMatrix4(root.matrixWorld);
  const center = bone.worldToLocal(worldMid.clone());
  const rootQ = root.getWorldQuaternion(new THREE.Quaternion());
  const boneQ = bone.getWorldQuaternion(new THREE.Quaternion());
  const offsetQ = boneQ.invert().multiply(rootQ);
  // Sizes in the avatar's outer (player) space.
  const radius = Math.max(size.x, size.z) * 0.5 * rootScale;
  return { bone, center, offsetQ, radius, top: size.y * 0.5 * rootScale, front: size.z * 0.5 * rootScale };
}
