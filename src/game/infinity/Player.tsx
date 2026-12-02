import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useMuseum } from "./lib/museum-store";
import { EYE, ROOMS, avatar, camBus, input, interactables, roomAt, walkable } from "./world";

/** Third-person follow camera: distance behind and height above the avatar's eyes. */
const FOLLOW_BACK = 3.4;
const FOLLOW_UP = 0.9;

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
  const s = useRef({
    pos: new THREE.Vector3(0, 11, 7),
    yaw: 0,
    pitch: -0.55,
    tween: null as Tween | null,
    saved: null as Pose | null,
    keys: new Set<string>(),
    frame: 0,
    bob: 0,
    follow: 0,
  });
  const camTmp = useRef(new THREE.Vector3());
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
      return { pos: new THREE.Vector3(...R.pos), yaw: R.yaw, pitch: -0.05 };
    };

    camBus.enter = () => {
      useMuseum.getState().setEntered(true);
      tweenTo(roomPose("atrium"), 3.6, 0);
    };
    camBus.flyTo = (r) => {
      useMuseum.getState().select(null);
      st.saved = null;
      useMuseum.getState().setRoom(r);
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
      if (!st.saved) st.saved = pose();
      tweenTo({ pos: camPos, yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y) }, 1.3, 0.3);
      if (document.pointerLockElement) document.exitPointerLock();
      useMuseum.getState().select(String(o.userData["productId"]));
    };

    camBus.focusAt = (wp, n, id) => {
      const look = wp.clone();
      const camPos = look.clone().addScaledVector(n, 3.1);
      camPos.y = look.y + 0.15;
      const d = look.clone().sub(camPos).normalize();
      tweenTo({ pos: camPos, yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y) }, 1.6, 0.6);
      if (document.pointerLockElement) document.exitPointerLock();
      const back = wp.clone().addScaledVector(n, 3.6);
      back.y = EYE;
      st.saved = { pos: back, yaw: Math.atan2(n.x, n.z), pitch: 0 };
      useMuseum.getState().setRoom(roomAt(back.x, back.z));
      useMuseum.getState().select(id);
    };

    const onKey = (e: KeyboardEvent, down: boolean) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return;
      const k = e.code;
      if (down) st.keys.add(k);
      else st.keys.delete(k);
      if (down && k === "Escape") useMuseum.getState().select(null);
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
      st.pitch = THREE.MathUtils.clamp(st.pitch - e.movementY * LOOK, -1.2, 1.2);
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
      const { entered, selectedId } = useMuseum.getState();
      if (!entered || selectedId || st.tween) return;
      const k = e.pointerType === "mouse" ? LOOK * 1.5 : TOUCH_LOOK;
      st.yaw -= (e.clientX - last.x) * k;
      st.pitch = THREE.MathUtils.clamp(st.pitch - (e.clientY - last.y) * k, -1.2, 1.2);
      last = { x: e.clientX, y: e.clientY };
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== lookId) return;
      lookId = null;
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) return;
      const { entered } = useMuseum.getState();
      if (!entered || st.tween) return;
      const locked = document.pointerLockElement === el;
      const r = el.getBoundingClientRect();
      const ndc = locked ? new THREE.Vector2(0, 0) : new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const o = pick(ndc);
      if (o) focus(o);
      else if (!locked && e.pointerType === "mouse" && !useMuseum.getState().selectedId) el.requestPointerLock?.();
    };

    const unsub = useMuseum.subscribe((state, prev) => {
      if (prev.selectedId && !state.selectedId && st.saved) {
        tweenTo(st.saved, 1.1, 0.2);
        st.saved = null;
      }
    });

    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    document.addEventListener("mousemove", onMouseMove);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      unsub();
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      document.removeEventListener("mousemove", onMouseMove);
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [camera, gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const st = s.current;
    const { entered, selectedId } = useMuseum.getState();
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
      if (len > 0.01) {
        const sp = (k.has("ShiftLeft") ? SPRINT : SPEED) * useMuseum.getState().look.speed * Math.min(1, len) * dt;
        const f = fwd / Math.max(1, len), r = rgt / Math.max(1, len);
        const dx = (-Math.sin(st.yaw) * f + Math.cos(st.yaw) * r) * sp;
        const dz = (-Math.cos(st.yaw) * f - Math.sin(st.yaw) * r) * sp;
        if (walkable(st.pos.x + dx, st.pos.z)) st.pos.x += dx;
        if (walkable(st.pos.x, st.pos.z + dz)) st.pos.z += dz;
        st.bob += sp * 2.2;
      }
      st.pos.y = THREE.MathUtils.damp(st.pos.y, EYE + Math.sin(st.bob) * 0.025, 10, dt);
      if (++st.frame % 15 === 0) {
        const r = roomAt(st.pos.x, st.pos.z);
        if (useMuseum.getState().room !== r) useMuseum.getState().setRoom(r);
      }
    }
    // Avatar follows the walking pose; it stays put while the camera visits an artwork.
    const walking = entered && !selectedId && !st.tween;
    let moving = false;
    if (walking) {
      moving = Math.abs(avatar.x - st.pos.x) + Math.abs(avatar.z - st.pos.z) > 0.0005;
      avatar.x = st.pos.x;
      avatar.z = st.pos.z;
      avatar.yaw = st.yaw;
    }
    avatar.moving = moving;
    avatar.visible = entered;
    st.follow = THREE.MathUtils.damp(st.follow, walking ? 1 : 0, 4, dt);
    // pull the camera in when a wall sits behind the avatar
    let back = FOLLOW_BACK * st.follow;
    const bx = Math.sin(st.yaw), bz = Math.cos(st.yaw);
    while (back > 0.4 && !walkable(st.pos.x + bx * back, st.pos.z + bz * back)) back -= 0.3;
    const cam = camTmp.current.set(st.pos.x + bx * back, st.pos.y + FOLLOW_UP * st.follow, st.pos.z + bz * back);
    camera.position.copy(cam);
    camera.rotation.set(st.pitch - 0.12 * st.follow, st.yaw, 0, "YXZ");

    if (entered && !selectedId && st.frame % 6 === 0 && document.pointerLockElement) {
      ray.current.setFromCamera(new THREE.Vector2(0, 0), camera);
      const hit = ray.current.intersectObjects(interactables, true)[0];
      let o: THREE.Object3D | null = hit && hit.distance < 10 ? hit.object : null;
      while (o && !o.userData["productId"]) o = o.parent;
      const id = o ? String(o.userData["productId"]) : null;
      if (useMuseum.getState().hovered !== id) useMuseum.getState().setHovered(id);
    }
    st.frame++;
  });
  return null;
}
