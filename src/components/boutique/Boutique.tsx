import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { fromCatalog } from "@/lib/boutique-types";
import type { Product as StoreProduct } from "@/lib/product-types";
import { Layout } from "./Layout";
import { Player } from "./Player";
import { Hud } from "./Hud";

function ReadySignal({ target }: { target: React.RefObject<HTMLDivElement | null> }) {
  const n = useRef(0);
  useFrame(() => {
    if (++n.current === 3 && target.current) target.current.dataset["sceneReady"] = "1";
  });
  return null;
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.25} />
      <hemisphereLight args={["#fff1dc", "#1a1a20", 0.5]} />
      <pointLight position={[0, 9, 0]} intensity={160} distance={30} color="#ffe2b0" />
      <pointLight position={[0, 4, 6]} intensity={60} distance={16} color="#fff0d8" />
      <spotLight position={[-7, 7, 6]} target-position={[-7, 1, 3]} angle={0.4} penumbra={0.6} intensity={120} color="#fff3e0" />
      <spotLight position={[7, 7, 6]} target-position={[7, 1, 3]} angle={0.4} penumbra={0.6} intensity={120} color="#fff3e0" />
      {[-16, -24, -31, 16, 24, 31].map((x) => (
        <pointLight key={x} position={[x, 4.8, 0]} intensity={45} distance={14} color="#ffe8c8" />
      ))}
      {[16, 24, 31].map((z) => (
        <pointLight key={`a${z}`} position={[0, 4.8, z]} intensity={45} distance={14} color="#ffe8c8" />
      ))}
    </>
  );
}

export default function Boutique({ store, error }: { store: StoreProduct[]; error?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const products = useMemo(() => fromCatalog(store), [store]);
  return (
    <div ref={wrap} className="fixed inset-0 bg-background">
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 62, near: 0.05, far: 120, position: [0, 11, 7] }}
        gl={{ antialias: false, toneMapping: THREE.NoToneMapping, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <color attach="background" args={["#050506"]} />
        <fog attach="fog" args={["#07070a", 30, 70]} />
        <Lights />
        <Environment frames={1} resolution={256}>
          <Lightformer intensity={3} position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} form="ring" color="#ffe3b5" />
          <Lightformer intensity={1.2} position={[-10, 3, 0]} rotation-y={Math.PI / 2} scale={[20, 1.5, 1]} color="#ffd9a0" />
          <Lightformer intensity={1.2} position={[10, 3, 0]} rotation-y={-Math.PI / 2} scale={[20, 1.5, 1]} color="#ffd9a0" />
          <Lightformer intensity={0.8} position={[0, 6, -12]} scale={[10, 4, 1]} color="#9fb6e0" />
        </Environment>
        <Suspense fallback={null}>
          <Layout products={products} />
        </Suspense>
        <Player />
        <ReadySignal target={wrap} />
        <EffectComposer multisampling={4}>
          <Bloom intensity={0.85} luminanceThreshold={0.9} luminanceSmoothing={0.2} mipmapBlur />
          <Vignette darkness={0.55} offset={0.35} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>
      <Hud products={products} store={store} {...(error ? { error } : {})} />
    </div>
  );
}
