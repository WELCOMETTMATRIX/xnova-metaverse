import { Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { useServerFn } from "@tanstack/react-start";
import { useMuseum } from "./lib/museum-store";
import { EVM_CHAINS, type EvmChain, type Nft } from "./lib/nft-types";
import { getCollections, getHoldings, getWaxHoldings } from "./lib/opensea.functions";
import { Character } from "./Character";
import { Gallery } from "./Gallery";
import { Player } from "./Player";
import { Hud } from "./Hud";

const MAX_PAGES = 5; // up to 1,000 works per OpenSea chain

function ReadySignal({ target }: { target: React.RefObject<HTMLDivElement | null> }) {
  const n = useRef(0);
  useFrame(() => {
    if (++n.current === 3 && target.current) target.current.dataset["sceneReady"] = "1";
  });
  return null;
}

function useLoadHoldings(owner?: string) {
  const holdings = useServerFn(getHoldings);
  const waxHoldings = useServerFn(getWaxHoldings);
  const collections = useServerFn(getCollections);
  useEffect(() => {
    let live = true;
    const asked = new Set<string>();
    const queue: string[] = [];
    let running = false;
    const pump = async () => {
      if (running) return;
      running = true;
      while (queue.length && live) {
        const batch = queue.splice(0, 20);
        const res = await collections({ data: { keys: batch } }).catch(() => ({}));
        if (live) useMuseum.getState().addInfos(res);
      }
      running = false;
    };
    const want = (nfts: Nft[]) => {
      for (const n of nfts) if (!asked.has(n.collKey)) { asked.add(n.collKey); queue.push(n.collKey); }
      void pump();
    };
    const loadEvm = async (chain: EvmChain) => {
      const st = useMuseum.getState();
      let cursor: string | undefined;
      for (let p = 0; p < MAX_PAGES && live; p++) {
        const res = await holdings({ data: { chain, ...(owner ? { owner } : {}), ...(cursor ? { cursor } : {}) } });
        if (!live) return;
        if (res.error) st.setError(res.error);
        st.addNfts(chain, res.nfts);
        want(res.nfts);
        if (!res.next) break;
        cursor = res.next;
      }
      if (live) st.setLoading(chain, false);
    };
    const loadWax = async () => {
      const st = useMuseum.getState();
      let page: number | null = 1;
      while (page && page <= 6 && live) {
        const res = await waxHoldings({ data: { page } });
        if (!live) return;
        if (res.error) st.setError(res.error);
        st.addNfts("wax", res.nfts);
        want(res.nfts);
        page = res.next;
      }
      if (live) st.setLoading("wax", false);
    };
    EVM_CHAINS.forEach((c) => void loadEvm(c).catch(() => useMuseum.getState().setLoading(c, false)));
    if (owner) useMuseum.getState().setLoading("wax", false); else void loadWax().catch(() => useMuseum.getState().setLoading("wax", false));
    return () => {
      live = false;
    };
  }, [holdings, waxHoldings, collections, owner]);
}

export default function Museum({ owner }: { owner?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  useLoadHoldings(owner);
  return (
    <div ref={wrap} className="fixed inset-0 bg-background">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ fov: 62, near: 0.05, far: 160, position: [0, 11, 7] }}
        gl={{ antialias: false, toneMapping: THREE.NoToneMapping, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <color attach="background" args={["#050506"]} />
        <fog attach="fog" args={["#07070a", 28, 75]} />
        <ambientLight intensity={0.45} />
        <hemisphereLight args={["#fff1dc", "#1a1a20", 0.7]} />
        <pointLight position={[0, 9, 0]} intensity={160} distance={30} color="#ffe2b0" />
        <pointLight position={[0, 4, 6]} intensity={60} distance={16} color="#fff0d8" />
        <Environment frames={1} resolution={256}>
          <Lightformer intensity={3} position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} form="ring" color="#ffe3b5" />
          <Lightformer intensity={1.2} position={[-10, 3, 0]} rotation-y={Math.PI / 2} scale={[20, 1.5, 1]} color="#ffd9a0" />
          <Lightformer intensity={1.2} position={[10, 3, 0]} rotation-y={-Math.PI / 2} scale={[20, 1.5, 1]} color="#ffd9a0" />
        </Environment>
        <Suspense fallback={null}>
          <Gallery />
        </Suspense>
        <Suspense fallback={null}>
          <Character />
        </Suspense>
        <Player />
        <ReadySignal target={wrap} />
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.7} luminanceThreshold={0.92} luminanceSmoothing={0.2} mipmapBlur />
          <Vignette darkness={0.55} offset={0.35} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>
      <Hud />
    </div>
  );
}
