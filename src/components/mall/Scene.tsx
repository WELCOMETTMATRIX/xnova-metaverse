import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { Product } from "@/lib/product-types";
import { Avatar } from "./Avatar";
import { Decor } from "./Decor";
import { EffectComposer, N8AO, Bloom, Vignette, SMAA, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Atrium, City, Flagship, ReflectiveFloor } from "./World";
import { Products } from "./Products";
import { productSlots, resolveCollision, wallBoxes, type Slot } from "./layout";
import { input, player, useUI } from "./state";

const WALK = 4.2, SPRINT = 8.5, ACCEL = 10, GRAVITY = 22, JUMP = 7.5, TURN = 12, INTERACT_R = 3.5;

function Stepper({ products, slots }: { products: Product[]; slots: Slot[] }) {
  const { camera } = useThree();
  const boxes = useMemo(() => wallBoxes(), []);
  const vel = useRef(new THREE.Vector2());
  const introT = useRef(0);
  const lastNear = useRef<string | null>(null);

  useFrame((_, d) => {
    const dt = Math.min(d, 0.05);
    const ui = useUI.getState();
    const playing = ui.phase === "play" && !ui.openProduct;

    // movement (camera-relative)
    let f = input.f + input.joyY, r = input.r + input.joyX;
    if (!playing) { f = 0; r = 0; }
    const len = Math.hypot(f, r);
    if (len > 1) { f /= len; r /= len; }
    const yaw = player.camYaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const max = input.sprint ? SPRINT : WALK;
    const tx = (fx * f + rx * r) * max, tz = (fz * f + rz * r) * max;
    const a = 1 - Math.exp(-ACCEL * dt);
    vel.current.x += (tx - vel.current.x) * a;
    vel.current.y += (tz - vel.current.y) * a;
    const [nx, nz] = resolveCollision(player.x + vel.current.x * dt, player.z + vel.current.y * dt, boxes, slots);
    player.x = nx; player.z = nz;
    player.speed = vel.current.length();
    if (player.speed > 0.3) {
      const target = Math.atan2(vel.current.x, vel.current.y);
      let diff = target - player.yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      player.yaw += diff * (1 - Math.exp(-TURN * dt));
    }
    if (input.jump && player.y <= 0 && playing) { player.vy = JUMP; }
    input.jump = false;
    player.vy -= GRAVITY * dt;
    player.y = Math.max(0, player.y + player.vy * dt);
    if (player.y === 0) player.vy = 0;

    // nearest product
    let best: string | null = null, bd = INTERACT_R;
    products.forEach((p, i) => {
      const s = slots[i];
      if (!s) return;
      const dd = Math.hypot(s.x - player.x, s.z - player.z);
      if (dd < bd) { bd = dd; best = p.id; }
    });
    if (best !== lastNear.current) { lastNear.current = best; ui.setNearest(best); }

    // camera
    const target = new THREE.Vector3(player.x, player.y + 1.0, player.z);
    if (ui.phase === "intro") {
      introT.current += dt * 0.12;
      const t = Math.min(introT.current, 1);
      const ang = Math.PI * 0.08 + t * 0.45;
      camera.position.set(Math.sin(ang) * (28 - t * 6), 11 - t * 3.5, Math.cos(ang) * (28 - t * 6));
      camera.lookAt(0, 4.5, -18);
    } else if (ui.panel === "style") {
      // Fitting-room camera: step smoothly in front of the character so outfit changes are clear.
      const frontYaw = player.yaw;
      const fitDist = 3.1;
      const desired = new THREE.Vector3(
        player.x + Math.sin(frontYaw) * fitDist - Math.cos(frontYaw) * 0.55,
        player.y + 1.15,
        player.z + Math.cos(frontYaw) * fitDist + Math.sin(frontYaw) * 0.55,
      );
      camera.position.lerp(desired, 1 - Math.exp(-7 * dt));
      camera.lookAt(player.x, player.y + 0.72, player.z);
    } else {
      const dist = player.camDist, pitch = player.camPitch;
      const desired = new THREE.Vector3(
        target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
        target.y + Math.sin(pitch) * dist,
        target.z + Math.cos(yaw) * Math.cos(pitch) * dist,
      );
      // Keep inside atrium / gallery ceilings
      desired.y = Math.min(desired.y, 10.5);
      camera.position.lerp(desired, 1 - Math.exp(-8 * dt));
      camera.lookAt(target);
    }
  });
  return null;
}

function Controls() {
  const { gl } = useThree();
  useEffect(() => {
    const el = gl.domElement;
    const keys = (e: KeyboardEvent, down: boolean) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toLowerCase();
      const set = (axis: "f" | "r", v: number) => { input[axis] = down ? v : input[axis] === v ? 0 : input[axis]; };
      if (k === "w" || k === "arrowup") set("f", 1);
      if (k === "s" || k === "arrowdown") set("f", -1);
      if (k === "d" || k === "arrowright") set("r", 1);
      if (k === "a" || k === "arrowleft") set("r", -1);
      if (k === "shift") input.sprint = down;
      if (k === " " && down) { input.jump = true; e.preventDefault(); }
      if (k === "e" && down) { const ui = useUI.getState(); if (ui.nearest && ui.phase === "play") ui.open(ui.nearest); }
      if (k === "escape" && down) { const ui = useUI.getState(); if (ui.openProduct) ui.open(null); else ui.setPanel(ui.panel ? null : "settings"); }
    };
    const kd = (e: KeyboardEvent) => keys(e, true), ku = (e: KeyboardEvent) => keys(e, false);
    let dragging = false, lx = 0, ly = 0;
    const pd = (e: PointerEvent) => { if (e.pointerType === "touch" && e.clientX < window.innerWidth / 2) return; dragging = true; lx = e.clientX; ly = e.clientY; };
    const pm = (e: PointerEvent) => {
      if (!dragging) return;
      player.camYaw -= (e.clientX - lx) * 0.005;
      player.camPitch = Math.max(0.05, Math.min(1.2, player.camPitch + (e.clientY - ly) * 0.004));
      lx = e.clientX; ly = e.clientY;
    };
    const pu = () => { dragging = false; };
    const wh = (e: WheelEvent) => { player.camDist = Math.max(3, Math.min(14, player.camDist + e.deltaY * 0.01)); };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    el.addEventListener("pointerdown", pd); window.addEventListener("pointermove", pm); window.addEventListener("pointerup", pu);
    el.addEventListener("wheel", wh, { passive: true });
    return () => {
      window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku);
      el.removeEventListener("pointerdown", pd); window.removeEventListener("pointermove", pm); window.removeEventListener("pointerup", pu);
      el.removeEventListener("wheel", wh);
    };
  }, [gl]);
  return null;
}

function Ready() {
  useFrame(({ gl }) => { gl.domElement.parentElement?.parentElement?.setAttribute("data-scene-ready", "true"); });
  return null;
}

export default function Scene({ products }: { products: Product[] }) {
  const shadows = useUI((s) => s.shadows);
  const slots = useMemo(() => productSlots(products.length), [products.length]);
  return (
    <div className="absolute inset-0">
      <Canvas
        shadows={shadows}
        dpr={[1, 2]}
        camera={{ fov: 54, near: 0.1, far: 900, position: [6, 11, 27] }}
        gl={{ antialias: false, toneMapping: THREE.NoToneMapping, powerPreference: "high-performance" }}
        onCreated={({ gl }) => { gl.outputColorSpace = THREE.SRGBColorSpace; }}
      >
        <color attach="background" args={["#08080a"]} />
        <fog attach="fog" args={["#0a090c", 65, 320]} />
        <ambientLight intensity={0.22} />
        <hemisphereLight args={["#fff2dd", "#1c1917", 0.72]} />
        <directionalLight
          position={[28, 54, 24]}
          intensity={1.9}
          color="#fff0d8"
          castShadow={shadows}
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-camera-left={-60}
          shadow-camera-right={60}
          shadow-camera-top={60}
          shadow-camera-bottom={-105}
        />
        <pointLight position={[0, 11.5, 0]} intensity={140} distance={48} color="#ffe2b4" />
        <pointLight position={[0, 5.5, 16]} intensity={55} distance={28} color="#fff0d8" />
        <pointLight position={[0, 8.5, -20]} intensity={75} distance={34} color="#ffe6bc" />
        <Environment frames={1} resolution={512}>
          <Lightformer intensity={3.2} position={[0, 14, 0]} rotation-x={Math.PI / 2} scale={[22, 22, 1]} form="ring" color="#ffe7bf" />
          <Lightformer intensity={1.3} color="#ffdba3" position={[-14, 4, -8]} rotation-y={Math.PI / 2} scale={[36, 2.2, 1]} />
          <Lightformer intensity={1.3} color="#ffdba3" position={[14, 4, -8]} rotation-y={-Math.PI / 2} scale={[36, 2.2, 1]} />
          <Lightformer intensity={0.9} color="#b7c6de" position={[0, 8, -28]} scale={[18, 5, 1]} />
        </Environment>
        <ReflectiveFloor />
        <City />
        <Atrium />
        <Flagship />
        <Suspense fallback={null}>
          <Avatar />
          <Decor />
          <Products products={products} slots={slots} />
        </Suspense>
        <Stepper products={products} slots={slots} />
        <Controls />
        <Ready />
        <EffectComposer multisampling={0}>
          <N8AO aoRadius={1.1} intensity={shadows ? 1.8 : 0.01} distanceFalloff={0.6} halfRes />
          <Bloom mipmapBlur intensity={0.42} luminanceThreshold={1.05} luminanceSmoothing={0.25} />
          <Vignette offset={0.32} darkness={0.42} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <SMAA />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
