import { Canvas } from "@react-three/fiber";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { useViewPreferences } from "./view-preferences";
import * as THREE from "three";
import { attachInput } from "./input";
import RenderProbe from "./RenderProbe";
import GraphicsBoundary from "./GraphicsBoundary";

/** Full-screen canvas wrapper that owns input listeners. */
export default function Viewport({ children, overlay, paused = false }: { children: ReactNode; overlay?: ReactNode; paused?: boolean }) {
  const attachWorld = useCallback((element: HTMLDivElement | null) => element ? attachInput(element) : undefined, []);
  const high = useViewPreferences().quality === "high";
  // Render at the screen's real pixel density (capped) so edges and text stay crisp instead of upscaled.
  const max = Math.max(1, Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1, high ? 2 : 1.5));
  // Drop resolution on slow devices instead of stuttering; recover when frames are fast again.
  const [dpr, setDpr] = useState(max);
  useEffect(() => setDpr(max), [max]);
  return (
    <GraphicsBoundary>
      <div className="fixed inset-0 overflow-hidden bg-background">
        <div ref={attachWorld} data-world className="absolute inset-0 touch-none">
          <Canvas frameloop={paused ? "never" : "always"} shadows="percentage" dpr={dpr} camera={{ fov: 55, near: 0.1, far: 900, position: [0, 6, 25] }} gl={{ antialias: false, toneMapping: THREE.ACESFilmicToneMapping, powerPreference: "high-performance" }}>
            <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(1, d - 0.25))} onIncline={() => setDpr((d) => Math.min(max, d + 0.25))} flipflops={4} />
            <RenderProbe />
            {children}
          </Canvas>
        </div>
        <div className="pointer-events-none absolute inset-0">{overlay}</div>
      </div>
    </GraphicsBoundary>
  );
}
