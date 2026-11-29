import * as THREE from "three";

export interface AnimationMeta {
  id: string;
  label: string;
  category: "Locomotion" | "Combat" | "Social";
  duration: number;
}

export const ANIMATION_LIST: AnimationMeta[] = [
  { id: "idle", label: "Idle", category: "Locomotion", duration: 2.4 },
  { id: "walk", label: "Walk", category: "Locomotion", duration: 1.0 },
  { id: "run", label: "Run", category: "Locomotion", duration: 0.68 },
  { id: "jump", label: "Jump", category: "Locomotion", duration: 1.1 },
  { id: "sit", label: "Sit", category: "Social", duration: 2.0 },
  { id: "attack", label: "Attack", category: "Combat", duration: 1.0 },
  { id: "magic_attack", label: "Magic Attack", category: "Combat", duration: 1.8 },
  { id: "punch", label: "Punch", category: "Combat", duration: 0.72 },
  { id: "punch_combo", label: "Punch Combo", category: "Combat", duration: 1.6 },
  { id: "emote", label: "Emote", category: "Social", duration: 1.6 },
  { id: "dance", label: "Dance", category: "Social", duration: 1.6 },
  { id: "victory", label: "Victory", category: "Social", duration: 1.5 },
];

function quatTrack(
  nodeName: string,
  times: number[],
  eulers: Array<[number, number, number]>
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, "XYZ");
  for (const [x, y, z] of eulers) {
    e.set(x, y, z);
    q.setFromEuler(e);
    values.push(q.x, q.y, q.z, q.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, values);
}

function posTrack(
  nodeName: string,
  times: number[],
  positions: Array<[number, number, number]>
): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  for (const [x, y, z] of positions) {
    values.push(x, y, z);
  }
  return new THREE.VectorKeyframeTrack(`${nodeName}.position`, times, values);
}

function scaleTrack(
  nodeName: string,
  times: number[],
  scales: Array<[number, number, number]>
): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  for (const [x, y, z] of scales) {
    values.push(x, y, z);
  }
  return new THREE.VectorKeyframeTrack(`${nodeName}.scale`, times, values);
}

const HIDE_ORB = scaleTrack("magicOrb", [0, 0.5], [
  [0.0001, 0.0001, 0.0001],
  [0.0001, 0.0001, 0.0001],
]);

export function createRobotAnimations(): THREE.AnimationClip[] {
  const clips: THREE.AnimationClip[] = [];

  // 1. IDLE
  clips.push(
    new THREE.AnimationClip("idle", 2.4, [
      posTrack("pelvis", [0, 1.2, 2.4], [
        [0, 0.66, 0],
        [0, 0.7, 0],
        [0, 0.66, 0],
      ]),
      quatTrack("head", [0, 0.8, 1.6, 2.4], [
        [0, 0, 0],
        [0.04, 0.14, 0.03],
        [-0.03, -0.14, -0.02],
        [0, 0, 0],
      ]),
      quatTrack("shoulderL", [0, 1.2, 2.4], [
        [0.05, 0, 0.12],
        [-0.04, 0, 0.18],
        [0.05, 0, 0.12],
      ]),
      quatTrack("shoulderR", [0, 1.2, 2.4], [
        [0.05, 0, -0.12],
        [-0.04, 0, -0.18],
        [0.05, 0, -0.12],
      ]),
      HIDE_ORB,
    ])
  );

  // 2. WALK
  clips.push(
    new THREE.AnimationClip("walk", 1.0, [
      posTrack("pelvis", [0, 0.25, 0.5, 0.75, 1.0], [
        [0, 0.66, 0],
        [0, 0.72, 0],
        [0, 0.66, 0],
        [0, 0.72, 0],
        [0, 0.66, 0],
      ]),
      quatTrack("torso", [0, 0.25, 0.5, 0.75, 1.0], [
        [0.06, 0.14, 0],
        [0.06, 0, 0.04],
        [0.06, -0.14, 0],
        [0.06, 0, -0.04],
        [0.06, 0.14, 0],
      ]),
      quatTrack("head", [0, 0.5, 1.0], [
        [-0.04, -0.08, 0],
        [-0.04, 0.08, 0],
        [-0.04, -0.08, 0],
      ]),
      quatTrack("hipL", [0, 0.25, 0.5, 0.75, 1.0], [
        [-0.55, 0, 0],
        [0, 0, 0],
        [0.5, 0, 0],
        [0.15, 0, 0],
        [-0.55, 0, 0],
      ]),
      quatTrack("shinL", [0, 0.25, 0.5, 0.75, 1.0], [
        [0.15, 0, 0],
        [0.05, 0, 0],
        [0.2, 0, 0],
        [0.65, 0, 0],
        [0.15, 0, 0],
      ]),
      quatTrack("hipR", [0, 0.25, 0.5, 0.75, 1.0], [
        [0.5, 0, 0],
        [0.15, 0, 0],
        [-0.55, 0, 0],
        [0, 0, 0],
        [0.5, 0, 0],
      ]),
      quatTrack("shinR", [0, 0.25, 0.5, 0.75, 1.0], [
        [0.2, 0, 0],
        [0.65, 0, 0],
        [0.15, 0, 0],
        [0.05, 0, 0],
        [0.2, 0, 0],
      ]),
      quatTrack("shoulderL", [0, 0.5, 1.0], [
        [0.5, 0, 0.16],
        [-0.5, 0, 0.16],
        [0.5, 0, 0.16],
      ]),
      quatTrack("shoulderR", [0, 0.5, 1.0], [
        [-0.5, 0, -0.16],
        [0.5, 0, -0.16],
        [-0.5, 0, -0.16],
      ]),
      HIDE_ORB,
    ])
  );

  // 3. RUN
  clips.push(
    new THREE.AnimationClip("run", 0.68, [
      posTrack("pelvis", [0, 0.17, 0.34, 0.51, 0.68], [
        [0, 0.62, 0],
        [0, 0.78, 0],
        [0, 0.62, 0],
        [0, 0.78, 0],
        [0, 0.62, 0],
      ]),
      quatTrack("torso", [0, 0.34, 0.68], [
        [0.26, 0.24, 0],
        [0.26, -0.24, 0],
        [0.26, 0.24, 0],
      ]),
      quatTrack("head", [0, 0.34, 0.68], [
        [-0.2, -0.12, 0],
        [-0.2, 0.12, 0],
        [-0.2, -0.12, 0],
      ]),
      quatTrack("hipL", [0, 0.17, 0.34, 0.51, 0.68], [
        [-0.9, 0, 0],
        [-0.1, 0, 0],
        [0.8, 0, 0],
        [0.2, 0, 0],
        [-0.9, 0, 0],
      ]),
      quatTrack("shinL", [0, 0.17, 0.34, 0.51, 0.68], [
        [0.35, 0, 0],
        [0.2, 0, 0],
        [0.55, 0, 0],
        [1.1, 0, 0],
        [0.35, 0, 0],
      ]),
      quatTrack("hipR", [0, 0.17, 0.34, 0.51, 0.68], [
        [0.8, 0, 0],
        [0.2, 0, 0],
        [-0.9, 0, 0],
        [-0.1, 0, 0],
        [0.8, 0, 0],
      ]),
      quatTrack("shinR", [0, 0.17, 0.34, 0.51, 0.68], [
        [0.55, 0, 0],
        [1.1, 0, 0],
        [0.35, 0, 0],
        [0.2, 0, 0],
        [0.55, 0, 0],
      ]),
      quatTrack("shoulderL", [0, 0.34, 0.68], [
        [0.95, 0, 0.22],
        [-0.95, 0, 0.22],
        [0.95, 0, 0.22],
      ]),
      quatTrack("forearmL", [0, 0.68], [
        [-0.65, 0, 0],
        [-0.65, 0, 0],
      ]),
      quatTrack("shoulderR", [0, 0.34, 0.68], [
        [-0.95, 0, -0.22],
        [0.95, 0, -0.22],
        [-0.95, 0, -0.22],
      ]),
      quatTrack("forearmR", [0, 0.68], [
        [-0.65, 0, 0],
        [-0.65, 0, 0],
      ]),
      HIDE_ORB,
    ])
  );

  // 4. JUMP
  clips.push(
    new THREE.AnimationClip("jump", 1.1, [
      posTrack("pelvis", [0, 0.2, 0.52, 0.85, 1.1], [
        [0, 0.66, 0],
        [0, 0.46, 0],
        [0, 1.32, 0],
        [0, 0.52, 0],
        [0, 0.66, 0],
      ]),
      quatTrack("hipL", [0, 0.2, 0.52, 0.85, 1.1], [
        [0, 0, 0],
        [-0.65, 0, 0],
        [-0.5, 0, 0],
        [-0.55, 0, 0],
        [0, 0, 0],
      ]),
      quatTrack("shinL", [0, 0.2, 0.52, 0.85, 1.1], [
        [0, 0, 0],
        [1.1, 0, 0],
        [0.9, 0, 0],
        [0.95, 0, 0],
        [0, 0, 0],
      ]),
      quatTrack("hipR", [0, 0.2, 0.52, 0.85, 1.1], [
        [0, 0, 0],
        [-0.65, 0, 0],
        [-0.5, 0, 0],
        [-0.55, 0, 0],
        [0, 0, 0],
      ]),
      quatTrack("shinR", [0, 0.2, 0.52, 0.85, 1.1], [
        [0, 0, 0],
        [1.1, 0, 0],
        [0.9, 0, 0],
        [0.95, 0, 0],
        [0, 0, 0],
      ]),
      quatTrack("shoulderL", [0, 0.2, 0.52, 1.1], [
        [0, 0, 0.14],
        [0.45, 0, 0.28],
        [-2.2, 0, 0.45],
        [0, 0, 0.14],
      ]),
      quatTrack("shoulderR", [0, 0.2, 0.52, 1.1], [
        [0, 0, -0.14],
        [0.45, 0, -0.28],
        [-2.2, 0, -0.45],
        [0, 0, -0.14],
      ]),
      HIDE_ORB,
    ])
  );

  // 5. SIT
  clips.push(
    new THREE.AnimationClip("sit", 2.0, [
      posTrack("pelvis", [0, 1.0, 2.0], [
        [0, 0.34, 0],
        [0, 0.36, 0],
        [0, 0.34, 0],
      ]),
      quatTrack("hipL", [0, 2.0], [
        [-1.35, 0, 0.12],
        [-1.35, 0, 0.12],
      ]),
      quatTrack("shinL", [0, 2.0], [
        [1.15, 0, 0],
        [1.15, 0, 0],
      ]),
      quatTrack("hipR", [0, 2.0], [
        [-1.35, 0, -0.12],
        [-1.35, 0, -0.12],
      ]),
      quatTrack("shinR", [0, 2.0], [
        [1.15, 0, 0],
        [1.15, 0, 0],
      ]),
      quatTrack("shoulderL", [0, 1.0, 2.0], [
        [-0.45, 0, 0.22],
        [-0.42, 0, 0.26],
        [-0.45, 0, 0.22],
      ]),
      quatTrack("shoulderR", [0, 1.0, 2.0], [
        [-0.45, 0, -0.22],
        [-0.42, 0, -0.26],
        [-0.45, 0, -0.22],
      ]),
      quatTrack("head", [0, 1.0, 2.0], [
        [0.06, 0.08, 0.04],
        [0.04, -0.08, -0.04],
        [0.06, 0.08, 0.04],
      ]),
      HIDE_ORB,
    ])
  );

  // 6. ATTACK (Heavy Gauntlet Overhead Smash)
  clips.push(
    new THREE.AnimationClip("attack", 1.0, [
      posTrack("pelvis", [0, 0.32, 0.52, 0.72, 1.0], [
        [0, 0.66, 0],
        [0, 0.78, -0.12],
        [0, 0.56, 0.2],
        [0, 0.6, 0.12],
        [0, 0.66, 0],
      ]),
      quatTrack("torso", [0, 0.32, 0.52, 1.0], [
        [0, 0, 0],
        [-0.28, -0.45, 0],
        [0.36, 0.42, 0],
        [0, 0, 0],
      ]),
      quatTrack("shoulderR", [0, 0.32, 0.52, 0.72, 1.0], [
        [0, 0, -0.14],
        [-2.75, 0, -0.32],
        [-0.35, 0, -0.18],
        [-0.5, 0, -0.16],
        [0, 0, -0.14],
      ]),
      quatTrack("shoulderL", [0, 0.32, 0.52, 1.0], [
        [0, 0, 0.14],
        [-0.4, 0, 0.5],
        [0.55, 0, 0.4],
        [0, 0, 0.14],
      ]),
      HIDE_ORB,
    ])
  );

  // 7. MAGIC ATTACK (Channel & Launch Glowing Energy Orb)
  clips.push(
    new THREE.AnimationClip("magic_attack", 1.8, [
      posTrack("pelvis", [0, 0.65, 1.05, 1.45, 1.8], [
        [0, 0.66, 0],
        [0, 0.94, -0.05],
        [0, 0.98, 0.12],
        [0, 0.72, 0.04],
        [0, 0.66, 0],
      ]),
      quatTrack("torso", [0, 0.65, 1.05, 1.8], [
        [0, 0, 0],
        [-0.16, 0, 0],
        [0.2, 0, 0],
        [0, 0, 0],
      ]),
      quatTrack("shoulderL", [0, 0.5, 0.95, 1.15, 1.8], [
        [0, 0, 0.14],
        [-1.35, 0.35, 0.35],
        [-1.55, 0.45, 0.2],
        [-1.4, -0.15, 0.6],
        [0, 0, 0.14],
      ]),
      quatTrack("shoulderR", [0, 0.5, 0.95, 1.15, 1.8], [
        [0, 0, -0.14],
        [-1.35, -0.35, -0.35],
        [-1.55, -0.45, -0.2],
        [-1.4, 0.15, -0.6],
        [0, 0, -0.14],
      ]),
      posTrack("magicOrb", [0, 0.45, 0.95, 1.35, 1.6, 1.8], [
        [0, 1.25, 0.72],
        [0, 1.38, 0.85],
        [0, 1.42, 0.95],
        [0, 1.4, 2.9],
        [0, 1.4, 3.3],
        [0, 1.25, 0.72],
      ]),
      scaleTrack("magicOrb", [0, 0.25, 0.95, 1.35, 1.55, 1.8], [
        [0.0001, 0.0001, 0.0001],
        [0.65, 0.65, 0.65],
        [1.25, 1.25, 1.25],
        [1.4, 1.4, 1.4],
        [0.0001, 0.0001, 0.0001],
        [0.0001, 0.0001, 0.0001],
      ]),
      quatTrack("magicOrb", [0, 0.9, 1.8], [
        [0, 0, 0],
        [1.5, 3.1, 0.8],
        [3.0, 6.2, 1.6],
      ]),
    ])
  );

  // 8. PUNCH (Fast Right Jab)
  clips.push(
    new THREE.AnimationClip("punch", 0.72, [
      posTrack("pelvis", [0, 0.18, 0.34, 0.72], [
        [0, 0.66, 0],
        [0, 0.62, -0.08],
        [0, 0.64, 0.18],
        [0, 0.66, 0],
      ]),
      quatTrack("torso", [0, 0.18, 0.34, 0.72], [
        [0, 0, 0],
        [0.05, -0.42, 0],
        [0.12, 0.55, 0],
        [0, 0, 0],
      ]),
      quatTrack("shoulderR", [0, 0.18, 0.34, 0.72], [
        [-0.3, 0, -0.16],
        [0.35, 0, -0.25],
        [-1.6, 0, -0.1],
        [-0.3, 0, -0.16],
      ]),
      quatTrack("shoulderL", [0, 0.18, 0.34, 0.72], [
        [-0.4, 0, 0.18],
        [-0.7, 0, 0.25],
        [0.25, 0, 0.35],
        [-0.4, 0, 0.18],
      ]),
      HIDE_ORB,
    ])
  );

  // 9. PUNCH COMBO (3-Hit Left Jab -> Right Cross -> Uppercut Slam)
  clips.push(
    new THREE.AnimationClip("punch_combo", 1.6, [
      posTrack("pelvis", [0, 0.25, 0.6, 1.0, 1.25, 1.6], [
        [0, 0.66, 0],
        [0, 0.63, 0.14],
        [0, 0.63, 0.22],
        [0, 0.52, 0.1],
        [0, 0.88, 0.24],
        [0, 0.66, 0],
      ]),
      quatTrack("torso", [0, 0.25, 0.6, 1.0, 1.25, 1.6], [
        [0, 0, 0],
        [0.08, -0.55, 0],
        [0.12, 0.6, 0],
        [0.22, -0.35, 0],
        [-0.18, 0.5, 0],
        [0, 0, 0],
      ]),
      quatTrack("shoulderL", [0, 0.25, 0.6, 1.0, 1.25, 1.6], [
        [-0.3, 0, 0.16],
        [-1.65, 0, 0.12],
        [0.3, 0, 0.28],
        [-0.6, 0, 0.35],
        [-2.35, 0, 0.25],
        [-0.3, 0, 0.16],
      ]),
      quatTrack("shoulderR", [0, 0.25, 0.6, 1.0, 1.25, 1.6], [
        [-0.3, 0, -0.16],
        [0.3, 0, -0.25],
        [-1.7, 0, -0.12],
        [0.4, 0, -0.35],
        [-2.4, 0, -0.2],
        [-0.3, 0, -0.16],
      ]),
      HIDE_ORB,
    ])
  );

  // 10. EMOTE (Friendly Wave + Happy Tilt)
  clips.push(
    new THREE.AnimationClip("emote", 1.6, [
      posTrack("pelvis", [0, 0.4, 0.8, 1.2, 1.6], [
        [0, 0.66, 0],
        [0, 0.74, 0],
        [0, 0.66, 0],
        [0, 0.74, 0],
        [0, 0.66, 0],
      ]),
      quatTrack("head", [0, 0.4, 1.2, 1.6], [
        [0, 0, 0],
        [-0.08, 0.12, -0.18],
        [-0.08, -0.12, 0.15],
        [0, 0, 0],
      ]),
      quatTrack("shoulderR", [0, 0.3, 0.65, 1.0, 1.3, 1.6], [
        [0, 0, -0.14],
        [-2.4, 0, -0.5],
        [-2.4, 0, -0.95],
        [-2.4, 0, -0.4],
        [-2.4, 0, -0.85],
        [0, 0, -0.14],
      ]),
      quatTrack("shoulderL", [0, 0.8, 1.6], [
        [0, 0, 0.18],
        [0.1, 0, 0.36],
        [0, 0, 0.18],
      ]),
      HIDE_ORB,
    ])
  );

  // 11. DANCE (Rhythmic Groove & Bounce)
  clips.push(
    new THREE.AnimationClip("dance", 1.6, [
      posTrack("pelvis", [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6], [
        [0, 0.64, 0],
        [0.08, 0.76, 0],
        [0, 0.62, 0],
        [-0.08, 0.76, 0],
        [0, 0.64, 0],
        [0.08, 0.76, 0],
        [0, 0.62, 0],
        [-0.08, 0.76, 0],
        [0, 0.64, 0],
      ]),
      quatTrack("torso", [0, 0.4, 0.8, 1.2, 1.6], [
        [0, 0.22, 0.1],
        [0, -0.22, -0.1],
        [0, 0.22, 0.1],
        [0, -0.22, -0.1],
        [0, 0.22, 0.1],
      ]),
      quatTrack("head", [0, 0.4, 0.8, 1.2, 1.6], [
        [0.08, -0.15, -0.14],
        [-0.06, 0.15, 0.14],
        [0.08, -0.15, -0.14],
        [-0.06, 0.15, 0.14],
        [0.08, -0.15, -0.14],
      ]),
      quatTrack("shoulderL", [0, 0.4, 0.8, 1.2, 1.6], [
        [-1.9, 0, 0.45],
        [-0.4, 0, 0.25],
        [-1.9, 0, 0.45],
        [-0.4, 0, 0.25],
        [-1.9, 0, 0.45],
      ]),
      quatTrack("shoulderR", [0, 0.4, 0.8, 1.2, 1.6], [
        [-0.4, 0, -0.25],
        [-1.9, 0, -0.45],
        [-0.4, 0, -0.25],
        [-1.9, 0, -0.45],
        [-0.4, 0, -0.25],
      ]),
      quatTrack("hipL", [0, 0.4, 0.8, 1.2, 1.6], [
        [-0.35, 0, 0.12],
        [0.15, 0, 0],
        [-0.35, 0, 0.12],
        [0.15, 0, 0],
        [-0.35, 0, 0.12],
      ]),
      quatTrack("hipR", [0, 0.4, 0.8, 1.2, 1.6], [
        [0.15, 0, 0],
        [-0.35, 0, -0.12],
        [0.15, 0, 0],
        [-0.35, 0, -0.12],
        [0.15, 0, 0],
      ]),
      HIDE_ORB,
    ])
  );

  // 12. VICTORY (Double Fist Pump + Spin)
  clips.push(
    new THREE.AnimationClip("victory", 1.5, [
      posTrack("pelvis", [0, 0.35, 0.75, 1.1, 1.5], [
        [0, 0.66, 0],
        [0, 1.05, 0],
        [0, 0.64, 0],
        [0, 0.78, 0],
        [0, 0.66, 0],
      ]),
      quatTrack("pelvis", [0, 0.35, 0.75, 1.5], [
        [0, 0, 0],
        [0, Math.PI, 0],
        [0, Math.PI * 2, 0],
        [0, Math.PI * 2, 0],
      ]),
      quatTrack("shoulderL", [0, 0.35, 0.85, 1.15, 1.5], [
        [0, 0, 0.14],
        [-2.5, 0, 0.45],
        [-2.1, 0, 0.3],
        [-2.6, 0, 0.5],
        [0, 0, 0.14],
      ]),
      quatTrack("shoulderR", [0, 0.35, 0.85, 1.15, 1.5], [
        [0, 0, -0.14],
        [-2.5, 0, -0.45],
        [-2.1, 0, -0.3],
        [-2.6, 0, -0.5],
        [0, 0, -0.14],
      ]),
      HIDE_ORB,
    ])
  );

  return clips;
}