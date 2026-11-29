import { Environment, Lightformer, Sky, Stars } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette, SMAA, N8AO, HueSaturation, BrightnessContrast } from "@react-three/postprocessing";
import type { Theme } from "./rooms";
import { useViewPreferences } from "./view-preferences";

const T = {
  dusk: { sun: [-80, 22, -60] as const, fog: "#d9a27a", sunColor: "#ffc48a", sunI: 2.6, amb: 0.45, hemiSky: "#ffd3a8", hemiGround: "#3b3447", bg: "#d9a27a", stars: false },
  noon: { sun: [60, 120, 40] as const, fog: "#bcd3e3", sunColor: "#fff6e8", sunI: 3, amb: 0.6, hemiSky: "#cfe6ff", hemiGround: "#59605a", bg: "#bcd3e3", stars: false },
  night: { sun: [40, 60, -50] as const, fog: "#141a2c", sunColor: "#9db4ff", sunI: 0.9, amb: 0.35, hemiSky: "#3b4a7a", hemiGround: "#0e0f16", bg: "#0d1222", stars: true },
  studio: { sun: [20, 40, 30] as const, fog: "#2a2c31", sunColor: "#ffffff", sunI: 2.2, amb: 0.7, hemiSky: "#f0f0f0", hemiGround: "#33353a", bg: "#2a2c31", stars: false },
};

export default function Atmosphere({ theme, fogFar = 320, shadowSize = 60, post = true }: { theme: Theme; fogFar?: number; shadowSize?: number; post?: boolean }) {
  const t = T[theme];
  const high = useViewPreferences().quality === "high";
  return (
    <>
      <color attach="background" args={[t.bg]} />
      <fog attach="fog" args={[t.fog, fogFar * 0.25, fogFar]} />
      {theme !== "studio" && theme !== "night" && <Sky sunPosition={[t.sun[0], t.sun[1], t.sun[2]]} turbidity={theme === "dusk" ? 8 : 3} rayleigh={theme === "dusk" ? 3 : 1} mieCoefficient={0.006} distance={4000} />}
      {t.stars && <Stars radius={300} depth={60} count={high ? 2500 : 1200} factor={5} fade />}
      <hemisphereLight args={[t.hemiSky, t.hemiGround, t.amb]} />
      <directionalLight
        position={[t.sun[0], t.sun[1], t.sun[2]]}
        intensity={t.sunI}
        color={t.sunColor}
        castShadow
        shadow-mapSize={high ? [4096, 4096] : [1024, 1024]}
        shadow-normalBias={0.02}
        shadow-radius={high ? 4 : 2}
        shadow-bias={-0.0004}
        shadow-camera-left={-shadowSize}
        shadow-camera-right={shadowSize}
        shadow-camera-top={shadowSize}
        shadow-camera-bottom={-shadowSize}
        shadow-camera-far={400}
      />
      <Environment resolution={high ? 256 : 128}>
        <Lightformer intensity={theme === "night" ? 0.6 : 2} color={t.hemiSky} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
        <Lightformer intensity={1.2} color={t.sunColor} position={[-6, 2, -2]} rotation-y={Math.PI / 2} scale={[20, 2, 1]} />
        <Lightformer intensity={0.8} color="#88a4c8" position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[20, 2, 1]} />
      </Environment>
      {post && (
        <EffectComposer multisampling={high ? 4 : 0}>
          {high && <N8AO aoRadius={2.2} intensity={2.4} distanceFalloff={1} quality={"high"} />}
          {!high && <SMAA />}
          <Bloom intensity={theme === "night" ? 0.9 : 0.45} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
          <HueSaturation saturation={theme === "night" ? 0.12 : 0.08} />
          <BrightnessContrast contrast={0.08} />
          <Vignette offset={0.25} darkness={0.55} />
        </EffectComposer>
      )}
    </>
  );
}
