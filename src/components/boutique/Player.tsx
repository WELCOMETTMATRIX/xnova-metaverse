import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useBoutique } from "@/lib/boutique-store";
import { useUI } from "@/components/mall/state";
import Avatar from "@/game/Avatar";
import { useCharacter } from "@/game/character-store";
import { createPlayer } from "@/game/sim";
import { normalizeLook } from "@/game/citizen";
import { useCitizen } from "@/game/profile-api";
import { ROOMS, camBus, input, interactables, roomAt, walkable } from "./world";

// Third-person follow camera behind the visitor's own citizen.
const CAM_DIST = 4.2, CAM_HEAD = 1.25, FOLLOW_PITCH = -0.22;

const SPEED = 4.2;
const SPRINT = 7;
const LOOK = 0.0022;
const TOUCH_LOOK = 0.005;

interface Pose { pos: THREE.Vector3; yaw: number; pitch: number }
interface Tween { from: Pose; to: Pose; t: number; dur: number; arc: number; done?: () => void }

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function lerpAngle(a: number, b: number, t: number) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export function Player() {
  const { camera, gl } = useThree();
  const character = useCharacter();
  const look = normalizeLook(useCitizen().data);
  const body = useMemo(() => createPlayer(ROOMS.atrium.pos[0], 0, ROOMS.atrium.pos[2]), []);
  const s = useRef({
    pos: new THREE.Vector3(0, 11, 7),
    yaw: 0,
    pitch: -0.55,
    tween: null as Tween | null,
    saved: null as Pose | null,
    keys: new Set<string>(),
    frame: 0,
    bob: 0,
  });
  const ray = useRef(new THREE.Raycaster());

  useEffect(() => {
    const st = s.current;
    const el = gl.domElement;
    const pose = (): Pose => ({ pos: st.pos.clone(), yaw: st.yaw, pitch: st.pitch });
    const tweenTo = (to: Pose, dur: number, arc = 0, done?: () => void) => {
      st.tween = done ? { from: pose(), to, t: 0, dur, arc, done } : { from: pose(), to, t: 0, dur, arc };
    };
    const roomPose = (r: keyof typeof ROOMS): Pose => {
      const R = ROOMS[r];
      body.x = R.pos[0]; body.z = R.pos[2]; body.heading = R.yaw + Math.PI; st.yaw = R.yaw; st.pitch = FOLLOW_PITCH;
      return followPose(body.x, body.z, R.yaw, FOLLOW_PITCH);
    };

    camBus.enter = () => {
      useBoutique.getState().setEntered(true);
      tweenTo(roomPose("atrium"), 3.6, 0);
    };
    camBus.flyTo = (r) => {
      useBoutique.getState().select(null);
      st.saved = null;
      useBoutique.getState().setRoom(r);
      tweenTo(roomPose(r), 2.4, 2.2);
    };

    const pick = (ndc: THREE.Vector2) => {
      ray.current.setFromCamera(ndc, camera);
      const hits = ray.current.intersectObjects(interactables, true);
      for (const h of hits) {
        let o: THREE.Object3D | null = h.object;
        while (o && !o.userData["productId"]) o = o.parent;
        if (o) return o;
      }
      return null;
    };

    const focus = (o: THREE.Object3D) => {
      const wp = o.getWorldPosition(new THREE.Vector3());
      const n = new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
      n.y = 0;
      n.normalize();
      const look = wp.clone().add(new THREE.Vector3(0, Number(o.userData["focusY"] ?? 0), 0));
      const camPos = look.clone().addScaledVector(n, Number(o.userData["focusDist"] ?? 1.8));
      camPos.y = look.y + 0.15;
      const d = look.clone().sub(camPos).normalize();
      st.saved = pose();
      tweenTo({ pos: camPos, yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y) }, 1.3, 0.3);
      if (document.pointerLockElement) document.exitPointerLock();
      const id = String(o.userData["productId"]);
      useBoutique.getState().select(id);
      useUI.getState().open(id);
    };

    const onKey = (e: KeyboardEvent, down: boolean) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return;
      const k = e.code;
      if (down) st.keys.add(k);
      else st.keys.delete(k);
      if (down && k === "Escape") { useBoutique.getState().select(null); useUI.getState().open(null); }
      if (down && (k === "KeyE" || k === "Enter") && document.pointerLockElement) {
        const o = pick(new THREE.Vector2(0, 0));
        if (o) focus(o);
      }
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);

    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== el) return;
      st.yaw -= e.movementX * LOOK;
      st.pitch = THREE.MathUtils.clamp(st.pitch - e.movementY * LOOK, -0.9, 0.3);
    };

    let lookId: number | null = null;
    let last = { x: 0, y: 0 };
    let start = { x: 0, y: 0 };
    const down = (e: PointerEvent) => {
      if (lookId !== null) return;
      lookId = e.pointerId;
      last = start = { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== lookId || document.pointerLockElement === el) return;
      const { entered, selectedId } = useBoutique.getState();
      if (!entered || selectedId || st.tween) return;
      const k = e.pointerType === "mouse" ? LOOK * 1.5 : TOUCH_LOOK;
      st.yaw -= (e.clientX - last.x) * k;
      st.pitch = THREE.MathUtils.clamp(st.pitch - (e.clientY - last.y) * k, -0.9, 0.3);
      last = { x: e.clientX, y: e.clientY };
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== lookId) return;
      lookId = null;
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) return;
      const { entered } = useBoutique.getState();
      if (!entered || st.tween) return;
      const locked = document.pointerLockElement === el;
      const r = el.getBoundingClientRect();
      const ndc = locked ? new THREE.Vector2(0, 0) : new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const o = pick(ndc);
      if (o) focus(o);
      else if (!locked && e.pointerType === "mouse" && !useBoutique.getState().selectedId) el.requestPointerLock?.();
    };

    const unsub = useBoutique.subscribe((state, prev) => {
      if (prev.selectedId && !state.selectedId && st.saved) {
        tweenTo(followPose(body.x, body.z, st.saved.yaw, FOLLOW_PITCH), 1.1, 0.2, () => { st.yaw = st.saved?.yaw ?? st.yaw; st.pitch = FOLLOW_PITCH; st.saved = null; });
      }
    });
    // Closing the product card returns to the floor.
    const unsubUI = useUI.subscribe((u, prev) => { if (prev.openProduct && !u.openProduct && useBoutique.getState().selectedId) useBoutique.getState().select(null); });

    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    document.addEventListener("mousemove", onMouseMove);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      unsub(); unsubUI();
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      document.removeEventListener("mousemove", onMouseMove);
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [camera, gl, body]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const st = s.current;
    const { entered, selectedId } = useBoutique.getState();
    if (st.tween) {
      const tw = st.tween;
      tw.t = Math.min(1, tw.t + dt / tw.dur);
      const e = ease(tw.t);
      st.pos.lerpVectors(tw.from.pos, tw.to.pos, e);
      st.pos.y += Math.sin(Math.PI * e) * tw.arc;
      st.yaw = lerpAngle(tw.from.yaw, tw.to.yaw, e);
      st.pitch = THREE.MathUtils.lerp(tw.from.pitch, tw.to.pitch, e);
      if (tw.t >= 1) {
        st.tween = null;
        tw.done?.();
      }
    } else if (!entered) {
      st.yaw += dt * 0.05; // idle orbit on the intro screen
    } else if (!selectedId) {
      const k = st.keys;
      const fwd = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) + input.forward;
      const rgt = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0) + input.right;
      const len = Math.hypot(fwd, rgt);
      const run = k.has("ShiftLeft") || k.has("ShiftRight");
      let speed = 0;
      if (len > 0.01) {
        const sp = (run ? SPRINT : SPEED) * Math.min(1, len);
        const f = fwd / Math.max(1, len), r = rgt / Math.max(1, len);
        const vx = (-Math.sin(st.yaw) * f + Math.cos(st.yaw) * r) * sp;
        const vz = (-Math.cos(st.yaw) * f - Math.sin(st.yaw) * r) * sp;
        if (walkable(body.x + vx * dt, body.z)) body.x += vx * dt;
        if (walkable(body.x, body.z + vz * dt)) body.z += vz * dt;
        speed = sp;
        const dh = Math.atan2(vx, vz) - body.heading;
        body.heading += Math.atan2(Math.sin(dh), Math.cos(dh)) * (1 - Math.exp(-14 * dt));
      }
      body.moving = speed / SPEED * (run ? 1.6 : 1) * (speed > 0 ? 1 : 0);
      const want = followPose(body.x, body.z, st.yaw, st.pitch);
      st.pos.lerp(want.pos, 1 - Math.exp(-12 * dt));
      if (++st.frame % 15 === 0) {
        const r = roomAt(body.x, body.z);
        if (useBoutique.getState().room !== r) useBoutique.getState().setRoom(r);
      }
    }
    if (selectedId || st.tween) body.moving = 0;
    camera.position.copy(st.pos);
    camera.rotation.set(st.pitch, st.yaw, 0, "YXZ");

    if (entered && !selectedId && st.frame % 6 === 0 && document.pointerLockElement) {
      ray.current.setFromCamera(new THREE.Vector2(0, 0), camera);
      const hit = ray.current.intersectObjects(interactables, true)[0];
      let o: THREE.Object3D | null = hit && hit.distance < 9 ? hit.object : null;
      while (o && !o.userData["productId"]) o = o.parent;
      const id = o ? String(o.userData["productId"]) : null;
      if (useBoutique.getState().hovered !== id) useBoutique.getState().setHovered(id);
    }
    st.frame++;
  });
  return (
    <Suspense fallback={null}>
      <Avatar character={character} player={body} npc outfit tint={look.robot_color} style={look.robot_style} />
    </Suspense>
  );
}

/** Camera pose behind and above the citizen, pulled in when a wall is in the way. */
function followPose(x: number, z: number, yaw: number, pitch: number): Pose {
  let d = CAM_DIST;
  while (d > 1.2 && !walkable(x + Math.sin(yaw) * d, z + Math.cos(yaw) * d)) d -= 0.25;
  const back = d * Math.cos(pitch);
  return { pos: new THREE.Vector3(x + Math.sin(yaw) * back, CAM_HEAD - Math.sin(pitch) * d, z + Math.cos(yaw) * back), yaw, pitch };
}
