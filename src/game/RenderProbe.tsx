import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";

export type RenderReport = { calls: number; triangles: number; frameMs: number; programs: number; pixelRatio: number; slowFrames: number };
declare global { interface Window { __renderReport?: () => RenderReport } }

/** Measure the renderer without rerendering the HUD every frame. */
export default function RenderProbe() {
  const { gl } = useThree();
  const report = useRef<RenderReport>({ calls: 0, triangles: 0, frameMs: 0, programs: 0, pixelRatio: 1, slowFrames: 0 });
  useEffect(() => { window.__renderReport = () => ({ ...report.current }); return () => { delete window.__renderReport; }; }, []);
  useFrame((_, dt) => {
    if (document.hidden || dt > 1) return;
    report.current = { calls: gl.info.render.calls, triangles: gl.info.render.triangles, frameMs: dt * 1000, programs: gl.info.programs?.length ?? 0, pixelRatio: gl.getPixelRatio(), slowFrames: report.current.slowFrames + (dt > 0.05 ? 1 : 0) };
  });
  return null;
}