import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Suspense } from "react";
import type { Artwork } from "./collection";
import Avatar from "../Avatar";
import { useCharacter } from "../character-store";
import { useCitizen } from "../profile-api";
import { normalizeLook } from "../citizen";
import { createPlayer } from "../sim";
import { formatUsd, type Market } from "./market";
import { bannerTexture, glowTexture, labelTexture, marbleTexture, plasterTexture } from "./textures";

// ---- Layout & feel constants ----
const HALF_W = 9;
const HEIGHT = 10;
const SPACING = 7;
const FIRST_Z = -4;
const EYE = 1.7;
const WALK_SPEED = 5.5;
const LOOK_SENS = 0.0042;
const CAM_DIST = 4.2; // third-person follow distance behind the citizen
const ART_Y = 4.1;
const ART_MAX = 3.4;

export type MoveInput = { forward: number; strafe: number };

type Props = {
  artworks: (Artwork | undefined)[];
  slots: number[];
  wingLabel: string;
  market: Market | undefined;
  candles: number[];
  onSelect: (id: number) => void;
  onOpenMarket: () => void;
  touchMove: React.RefObject<MoveInput>;
  resetKey: number;
};

function hallLength(slots: number) {
  const perSide = Math.ceil(slots / 2);
  return { start: 8, end: FIRST_Z - (perSide - 1) * SPACING - 7 };
}

export default function MuseumScene(props: Props) {
  const [ready, setReady] = useState(false);
  return (
    <div className="absolute inset-0" data-scene-ready={ready ? "" : undefined}>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 62, near: 0.1, far: 140, position: [0, EYE, 6] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          requestAnimationFrame(() => setReady(true));
        }}
      >
        <color attach="background" args={["#0b0a0c"]} />
        <fog attach="fog" args={["#0b0a0c", 18, 85]} />
        <World {...props} />
      </Canvas>
    </div>
  );
}

function World({ artworks, slots, wingLabel, market, candles, onSelect, onOpenMarket, touchMove, resetKey }: Props) {
  const { start, end } = hallLength(slots.length);
  const length = start - end;
  const midZ = (start + end) / 2;
  const sculptureZ = FIRST_Z - SPACING * 2 - SPACING / 2;

  return (
    <>
      <Player bounds={{ minZ: end + 1.5, maxZ: start - 1 }} sculpture={[0, sculptureZ]} touchMove={touchMove} resetKey={resetKey} />
      <ambientLight intensity={0.22} color="#ffe9d0" />
      <hemisphereLight args={["#fff1dc", "#1a1410", 0.35]} />
      {Array.from({ length: Math.ceil(length / 12) }, (_, i) => (
        <pointLight key={i} position={[0, HEIGHT - 1.4, start - 4 - i * 12]} intensity={55} distance={22} decay={1.6} color="#ffdcb0" />
      ))}
      <Environment resolution={128}>
        <Lightformer intensity={2.2} position={[0, 6, 0]} scale={[12, 12, 1]} rotation-x={Math.PI / 2} color="#fff2dd" />
        <Lightformer intensity={1.2} color="#c9a46a" position={[-6, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 2, 1]} />
        <Lightformer intensity={0.8} color="#88a0b8" position={[6, 2, 1]} rotation-y={-Math.PI / 2} scale={[20, 2, 1]} />
      </Environment>

      <Architecture start={start} end={end} midZ={midZ} length={length} />
      <EntranceBanner z={start} wingLabel={wingLabel} />
      <Sculpture z={sculptureZ} />
      <MarketScreen z={end} market={market} candles={candles} onClick={onOpenMarket} />

      {slots.map((id, i) => {
        const left = i % 2 === 0;
        const row = Math.floor(i / 2);
        const z = FIRST_Z - row * SPACING;
        return <Painting key={id} id={id} art={artworks[i]} left={left} z={z} onSelect={onSelect} />;
      })}
    </>
  );
}

function Player({ bounds, sculpture, touchMove, resetKey }: {
  bounds: { minZ: number; maxZ: number };
  sculpture: [number, number];
  touchMove: React.RefObject<MoveInput>;
  resetKey: number;
}) {
  const { camera, gl } = useThree();
  const keys = useRef(new Set<string>());
  const look = useRef({ yaw: 0, pitch: -0.02 });
  const vel = useRef(new THREE.Vector3());
  const body = useMemo(() => createPlayer(0, 0, bounds.maxZ - 1), [bounds.maxZ]);
  const character = useCharacter();
  const profile = useCitizen();
  const lookStyle = normalizeLook(profile.data);

  useEffect(() => {
    body.x = 0; body.z = bounds.maxZ - 1; body.heading = Math.PI;
    camera.position.set(0, EYE, bounds.maxZ - 1);
    look.current = { yaw: 0, pitch: -0.02 };
    vel.current.set(0, 0, 0);
  }, [resetKey, camera, bounds.maxZ, body]);

  useEffect(() => {
    const typing = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    };
    const down = (e: KeyboardEvent) => {
      if (typing(e)) return;
      keys.current.add(e.code);
      if (e.code.startsWith("Arrow")) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const blur = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);

    const el = gl.domElement;
    let dragging = false;
    let lx = 0, ly = 0;
    const pd = (e: PointerEvent) => { dragging = true; lx = e.clientX; ly = e.clientY; };
    const pm = (e: PointerEvent) => {
      if (!dragging) return;
      look.current.yaw -= (e.clientX - lx) * LOOK_SENS;
      look.current.pitch = THREE.MathUtils.clamp(look.current.pitch - (e.clientY - ly) * LOOK_SENS, -1.1, 1.1);
      lx = e.clientX; ly = e.clientY;
    };
    const pu = () => { dragging = false; };
    el.addEventListener("pointerdown", pd);
    window.addEventListener("pointermove", pm);
    window.addEventListener("pointerup", pu);
    el.style.touchAction = "none";
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      el.removeEventListener("pointerdown", pd);
      window.removeEventListener("pointermove", pm);
      window.removeEventListener("pointerup", pu);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = keys.current;
    const tm = touchMove.current ?? { forward: 0, strafe: 0 };
    const turn = (k.has("KeyQ") ? 1 : 0) - (k.has("KeyE") ? 1 : 0);
    look.current.yaw += turn * 1.8 * dt;
    let f = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) + tm.forward;
    let s = (k.has("KeyD") ? 1 : 0) - (k.has("KeyA") ? 1 : 0) + tm.strafe;
    if (k.has("ArrowLeft")) look.current.yaw += 1.8 * dt;
    if (k.has("ArrowRight")) look.current.yaw -= 1.8 * dt;
    const len = Math.hypot(f, s);
    if (len > 1) { f /= len; s /= len; }
    const run = k.has("ShiftLeft") || k.has("ShiftRight") ? 1.8 : 1;
    const { yaw, pitch } = look.current;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const target = new THREE.Vector3((fx * f + rx * s) * WALK_SPEED * run, 0, (fz * f + rz * s) * WALK_SPEED * run);
    vel.current.lerp(target, 1 - Math.exp(-10 * dt));
    const p = body;
    p.x += vel.current.x * dt;
    p.z += vel.current.z * dt;
    p.x = THREE.MathUtils.clamp(p.x, -HALF_W + 1.2, HALF_W - 1.2);
    p.z = THREE.MathUtils.clamp(p.z, bounds.minZ, bounds.maxZ);
    const dx = p.x - sculpture[0], dz = p.z - sculpture[1];
    const d = Math.hypot(dx, dz);
    if (d < 2.6 && d > 0.0001) { p.x = sculpture[0] + (dx / d) * 2.6; p.z = sculpture[1] + (dz / d) * 2.6; }
    p.vx = vel.current.x; p.vz = vel.current.z;
    const speed = Math.hypot(vel.current.x, vel.current.z);
    p.moving = speed / WALK_SPEED;
    if (speed > 0.1) {
      const dh = Math.atan2(vel.current.x, vel.current.z) - p.heading;
      p.heading += Math.atan2(Math.sin(dh), Math.cos(dh)) * (1 - Math.exp(-14 * dt));
    }
    // Camera follows behind and above the citizen, looking where the player looks.
    const back = CAM_DIST * Math.cos(pitch * 0.5);
    camera.position.set(p.x + Math.sin(yaw) * back, EYE + 0.6 - Math.sin(pitch) * CAM_DIST * 0.6, p.z + Math.cos(yaw) * back);
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -HALF_W + 0.4, HALF_W - 0.4);
    camera.rotation.set(pitch, yaw, 0, "YXZ");
  });
  return (
    <Suspense fallback={null}>
      <Avatar character={character} player={body} tint={lookStyle.robot_color} style={lookStyle.robot_style} />
    </Suspense>
  );
}

function Architecture({ start, end, midZ, length }: { start: number; end: number; midZ: number; length: number }) {
  const marble = useMemo(() => {
    const t = marbleTexture();
    t.repeat.set(HALF_W / 2.5, length / 5);
    return t;
  }, [length]);
  const wall = useMemo(() => {
    const t = plasterTexture("#3a332c");
    t.repeat.set(length / 6, 2);
    return t;
  }, [length]);
  const endWall = useMemo(() => {
    const t = plasterTexture("#3a332c");
    t.repeat.set(3, 2);
    return t;
  }, []);
  const gold = <meshStandardMaterial color="#c9a25a" metalness={1} roughness={0.28} />;
  const columnZs = useMemo(() => {
    const zs: number[] = [];
    for (let z = FIRST_Z + SPACING / 2; z > end + 2; z -= SPACING) zs.push(z);
    return zs;
  }, [end]);

  return (
    <group>
      {/* Floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, midZ]} receiveShadow>
        <planeGeometry args={[HALF_W * 2, length]} />
        <MeshReflectorMaterial
          map={marble}
          resolution={512}
          mixBlur={1.2}
          mixStrength={2.2}
          blur={[400, 120]}
          roughness={0.55}
          metalness={0.25}
          depthScale={0}
          mirror={0.6}
          color="#9a958f"
        />
      </mesh>
      {/* Center runner */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, midZ]}>
        <planeGeometry args={[3.2, length - 4]} />
        <meshStandardMaterial color="#3a1214" roughness={0.95} />
      </mesh>
      {[-1.7, 1.7].map((x) => (
        <mesh key={x} rotation-x={-Math.PI / 2} position={[x, 0.007, midZ]}>
          <planeGeometry args={[0.12, length - 4]} />
          <meshStandardMaterial color="#c9a25a" metalness={1} roughness={0.35} />
        </mesh>
      ))}
      {/* Side walls */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * HALF_W, HEIGHT / 2, midZ]} rotation-y={-side * Math.PI / 2}>
            <planeGeometry args={[length, HEIGHT]} />
            <meshStandardMaterial map={wall} roughness={0.92} />
          </mesh>
          {/* wainscot */}
          <mesh position={[side * (HALF_W - 0.06), 0.65, midZ]}>
            <boxGeometry args={[0.12, 1.3, length]} />
            <meshStandardMaterial color="#17130f" roughness={0.5} metalness={0.2} />
          </mesh>
          <mesh position={[side * (HALF_W - 0.13), 1.32, midZ]}>
            <boxGeometry args={[0.06, 0.06, length]} />
            {gold}
          </mesh>
          {/* cornice */}
          <mesh position={[side * (HALF_W - 0.2), HEIGHT - 1.6, midZ]}>
            <boxGeometry args={[0.4, 0.22, length]} />
            <meshStandardMaterial color="#e8e0d2" roughness={0.6} />
          </mesh>
          <mesh position={[side * (HALF_W - 0.42), HEIGHT - 1.72, midZ]}>
            <boxGeometry args={[0.05, 0.05, length]} />
            {gold}
          </mesh>
          {columnZs.map((z) => (
            <group key={z} position={[side * (HALF_W - 0.45), 0, z]}>
              <mesh position={[0, 0.25, 0]}>
                <boxGeometry args={[1.1, 0.5, 1.1]} />
                <meshStandardMaterial color="#e6dfd3" roughness={0.35} />
              </mesh>
              <mesh position={[0, HEIGHT / 2 - 0.5, 0]}>
                <cylinderGeometry args={[0.38, 0.42, HEIGHT - 2.2, 24]} />
                <meshStandardMaterial color="#ece6da" roughness={0.3} metalness={0.05} />
              </mesh>
              <mesh position={[0, HEIGHT - 1.75, 0]}>
                <boxGeometry args={[1.05, 0.35, 1.05]} />
                <meshStandardMaterial color="#e6dfd3" roughness={0.35} />
              </mesh>
              <mesh position={[0, HEIGHT - 1.95, 0]}>
                <torusGeometry args={[0.43, 0.04, 8, 32]} />
                {gold}
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {/* End walls */}
      {[start, end].map((z, i) => (
        <mesh key={z} position={[0, HEIGHT / 2, z]} rotation-y={i === 0 ? Math.PI : 0}>
          <planeGeometry args={[HALF_W * 2, HEIGHT]} />
          <meshStandardMaterial map={endWall} roughness={0.92} />
        </mesh>
      ))}
      {/* Ceiling with skylight coffers */}
      <mesh rotation-x={Math.PI / 2} position={[0, HEIGHT, midZ]}>
        <planeGeometry args={[HALF_W * 2, length]} />
        <meshStandardMaterial color="#1a1714" roughness={1} />
      </mesh>
      {Array.from({ length: Math.floor((length - 4) / 6) }, (_, i) => (
        <group key={i} position={[0, HEIGHT - 0.02, start - 5 - i * 6]}>
          <mesh rotation-x={Math.PI / 2}>
            <planeGeometry args={[6.4, 4.2]} />
            <meshBasicMaterial color="#ffe8c8" toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.08, 0]}>
            <boxGeometry args={[6.8, 0.14, 4.6]} />
            <meshStandardMaterial color="#c9a25a" metalness={1} roughness={0.3} wireframe={false} transparent opacity={0} />
          </mesh>
          {[-3.3, 3.3].map((x) => (
            <mesh key={x} position={[x, -0.1, 0]}>
              <boxGeometry args={[0.12, 0.2, 4.4]} />
              {gold}
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function EntranceBanner({ z, wingLabel }: { z: number; wingLabel: string }) {
  const tex = useMemo(
    () =>
      bannerTexture([
        { text: "XNOVA", size: 260, color: "#d9b46c", kind: "serif" },
        { text: `MEMEXCORP COLLECTION · ${wingLabel.toUpperCase()}`, size: 64, color: "#efe7d8", kind: "sans" },
      ]),
    [wingLabel],
  );
  return (
    <mesh position={[0, 6.2, z - 0.05]} rotation-y={Math.PI}>
      <planeGeometry args={[12, 3]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  );
}

function Sculpture({ z }: { z: number }) {
  const core = useRef<THREE.Mesh>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const label = useMemo(
    () => bannerTexture([{ text: "$XNOVA", size: 220, color: "#d9b46c", kind: "serif" }, { text: "SOLANA · THE NOVA STANDARD", size: 60, color: "#efe7d8", kind: "sans" }], 2048, 640),
    [],
  );
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (core.current) { core.current.rotation.y += dt * 0.4; core.current.position.y = 3.3 + Math.sin(t * 0.8) * 0.12; }
    if (ringA.current) { ringA.current.rotation.x += dt * 0.5; ringA.current.rotation.y += dt * 0.2; }
    if (ringB.current) { ringB.current.rotation.z += dt * 0.35; ringB.current.rotation.x -= dt * 0.25; }
  });
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[1.5, 1.7, 1.2, 48]} />
        <meshStandardMaterial color="#efe9de" roughness={0.25} />
      </mesh>
      <mesh position={[0, 1.22, 0]}>
        <torusGeometry args={[1.5, 0.05, 8, 64]} />
        <meshStandardMaterial color="#c9a25a" metalness={1} roughness={0.25} />
      </mesh>
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.5, 0.9, 0.6, 32]} />
        <meshStandardMaterial color="#14110e" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh ref={core} position={[0, 3.3, 0]}>
        <icosahedronGeometry args={[0.9, 0]} />
        <meshStandardMaterial color="#e0b25c" metalness={1} roughness={0.15} emissive="#5a3a10" emissiveIntensity={0.4} />
      </mesh>
      <mesh ref={ringA} position={[0, 3.3, 0]}>
        <torusGeometry args={[1.45, 0.035, 12, 96]} />
        <meshStandardMaterial color="#f3d9a4" metalness={1} roughness={0.2} />
      </mesh>
      <mesh ref={ringB} position={[0, 3.3, 0]}>
        <torusGeometry args={[1.75, 0.02, 12, 96]} />
        <meshStandardMaterial color="#c9a25a" metalness={1} roughness={0.2} />
      </mesh>
      <pointLight position={[0, 5.6, 0]} intensity={30} distance={9} color="#ffd9a0" />
      {[0, Math.PI].map((r) => (
        <mesh key={r} position={[Math.sin(r) * 1.71, 0.62, Math.cos(r) * 1.71]} rotation-y={r}>
          <planeGeometry args={[2.4, 0.75]} />
          <meshBasicMaterial map={label} transparent toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Painting({ id, art, left, z, onSelect }: { id: number; art: Artwork | undefined; left: boolean; z: number; onSelect: (id: number) => void }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const [hover, setHover] = useState(false);
  const glow = useMemo(() => glowTexture(), []);
  const plaque = useMemo(() => labelTexture(art?.name ?? `MEMEXCORP #${id}`, `MEMEXCORP · #${id} · Polygon`), [art?.name, id]);

  useEffect(() => {
    setTex(null);
    if (!art?.image) return;
    let cancelled = false;
    let texture: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(
      art.image,
      (t) => {
        if (cancelled) { t.dispose(); return; }
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        texture = t;
        setTex(t);
      },
      undefined,
      () => {},
    );
    return () => { cancelled = true; texture?.dispose(); };
  }, [art?.image]);

  const img = tex?.image as { width?: number; height?: number } | undefined;
  const aspect = img?.width && img?.height ? img.width / img.height : 1;
  const w = aspect >= 1 ? ART_MAX : ART_MAX * aspect;
  const h = aspect >= 1 ? ART_MAX / aspect : ART_MAX;
  const x = left ? -HALF_W + 0.04 : HALF_W - 0.04;
  const rot = left ? Math.PI / 2 : -Math.PI / 2;
  const border = 0.22;

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onSelect(id);
  };

  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      {/* light wash on wall */}
      <mesh position={[0, ART_Y + 0.4, 0.01]}>
        <planeGeometry args={[w + 3, h + 4]} />
        <meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={hover ? 0.75 : 0.5} />
      </mesh>
      {/* ceiling spot fixture */}
      <mesh position={[0, HEIGHT - 2.1, 1.1]} rotation-x={0.7}>
        <cylinderGeometry args={[0.1, 0.16, 0.42, 16]} />
        <meshStandardMaterial color="#111" metalness={0.8} roughness={0.3} />
      </mesh>
      <group position={[0, ART_Y, 0.08]} onClick={click}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ""; }}
      >
        <mesh>
          <boxGeometry args={[w + border * 2, h + border * 2, 0.12]} />
          <meshStandardMaterial color="#b88f45" metalness={1} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0, 0.065]}>
          <planeGeometry args={[w + 0.12, h + 0.12]} />
          <meshStandardMaterial color="#0c0b0a" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.07]}>
          <planeGeometry args={[w, h]} />
          {tex ? (
            <meshBasicMaterial key={tex.uuid} map={tex} toneMapped={false} />
          ) : (
            <meshStandardMaterial color="#1d1a17" roughness={0.8} />
          )}
        </mesh>
      </group>
      {/* plaque */}
      <group position={[w / 2 + 0.9, 1.75, 0.05]}>
        <mesh>
          <boxGeometry args={[1.1, 0.34, 0.04]} />
          <meshStandardMaterial color="#c9a25a" metalness={1} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[1.04, 0.3]} />
          <meshStandardMaterial map={plaque} roughness={0.6} />
        </mesh>
      </group>
      {/* stanchion rope */}
      <group position={[0, 0, 1.6]}>
        {[-w / 2 - 0.4, w / 2 + 0.4].map((px) => (
          <group key={px} position={[px, 0, 0]}>
            <mesh position={[0, 0.5, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 1, 12]} />
              <meshStandardMaterial color="#c9a25a" metalness={1} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.03, 0]}>
              <cylinderGeometry args={[0.18, 0.2, 0.06, 20]} />
              <meshStandardMaterial color="#c9a25a" metalness={1} roughness={0.25} />
            </mesh>
            <mesh position={[0, 1.02, 0]}>
              <sphereGeometry args={[0.07, 16, 16]} />
              <meshStandardMaterial color="#c9a25a" metalness={1} roughness={0.25} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.88, 0]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.025, 0.025, w + 0.8, 8]} />
          <meshStandardMaterial color="#6e1a1f" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

function MarketScreen({ z, market, candles, onClick }: { z: number; market: Market | undefined; candles: number[]; onClick: () => void }) {
  const { canvas, tex } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 900;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { canvas: c, tex: t };
  }, []);

  useEffect(() => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0e0d10");
    bg.addColorStop(1, "#16120d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(201,162,90,0.12)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(0, 260 + i * 70); ctx.lineTo(W, 260 + i * 70); ctx.stroke(); }
    ctx.fillStyle = "#d9b46c";
    ctx.font = `600 96px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText("$XNOVA", 70, 130);
    ctx.fillStyle = "#9c9388";
    ctx.font = `500 34px Manrope, Arial, sans-serif`;
    ctx.fillText("SOLANA · LIVE MARKET · 1H CANDLES", 74, 185);
    if (market) {
      const up = market.change.h24 >= 0;
      ctx.textAlign = "right";
      ctx.fillStyle = "#f3ede2";
      ctx.font = `600 92px Manrope, Arial, sans-serif`;
      ctx.fillText(formatUsd(market.priceUsd), W - 70, 125);
      ctx.fillStyle = up ? "#5fd49a" : "#ef6b6b";
      ctx.font = `600 40px Manrope, Arial, sans-serif`;
      ctx.fillText(`${up ? "▲" : "▼"} ${Math.abs(market.change.h24).toFixed(2)}% 24h`, W - 70, 185);
      ctx.textAlign = "left";
      const stats: [string, string][] = [
        ["MARKET CAP", formatUsd(market.fdvUsd)],
        ["LIQUIDITY", formatUsd(market.liquidityUsd)],
        ["VOLUME 24H", formatUsd(market.volume24h)],
        ["TRADES 24H", String(market.buys24h + market.sells24h)],
      ];
      stats.forEach(([k, v], i) => {
        const x = 70 + i * 375;
        ctx.fillStyle = "#8a8277";
        ctx.font = `500 26px Manrope, Arial, sans-serif`;
        ctx.fillText(k, x, H - 95);
        ctx.fillStyle = "#efe7d8";
        ctx.font = `600 44px Manrope, Arial, sans-serif`;
        ctx.fillText(v, x, H - 45);
      });
    } else {
      ctx.fillStyle = "#9c9388";
      ctx.font = `500 40px Manrope, Arial, sans-serif`;
      ctx.fillText("Loading live market…", 74, 450);
    }
    if (candles.length > 1) {
      const top = 250, bottom = H - 160, left = 70, right = W - 70;
      const min = Math.min(...candles), max = Math.max(...candles);
      const span = max - min || max || 1;
      const pts = candles.map((v, i) => [left + (i / (candles.length - 1)) * (right - left), bottom - ((v - min) / span) * (bottom - top)] as const);
      const grad = ctx.createLinearGradient(0, top, 0, bottom);
      grad.addColorStop(0, "rgba(217,180,108,0.45)");
      grad.addColorStop(1, "rgba(217,180,108,0)");
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.lineTo(right, bottom);
      ctx.lineTo(left, bottom);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.strokeStyle = "#e7c27a";
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(239,231,216,0.55)";
    ctx.font = `500 26px Manrope, Arial, sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText("Click the screen for the pro chart", W - 70, H - 140 + 0);
    ctx.textAlign = "left";
    tex.needsUpdate = true;
  }, [market, candles, canvas, tex]);

  const sw = 11, sh = sw * (9 / 16);
  return (
    <group position={[0, 4.6, z + 0.1]}>
      <mesh>
        <boxGeometry args={[sw + 0.5, sh + 0.5, 0.2]} />
        <meshStandardMaterial color="#b88f45" metalness={1} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.11]} onClick={(e) => { e.stopPropagation(); if (e.delta <= 6) onClick(); }}
        onPointerOver={() => { document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { document.body.style.cursor = ""; }}
      >
        <planeGeometry args={[sw, sh]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0, 2.5]} intensity={8} distance={9} color="#ffd9a0" />
    </group>
  );
}
