import { useUI } from "./state";

export function Intro() {
  const setPhase = useUI((s) => s.setPhase);
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-linear-to-t from-background via-background/55 to-background/30 px-6">
      <div className="text-center">
        <p className="text-[11px] uppercase tracking-[0.55em] text-primary">MEMEX CORP · Flagship Atelier</p>
        <h1 className="intro-logo mt-4 font-display text-5xl font-medium tracking-[0.25em] text-foreground sm:text-7xl">HOLOMALL</h1>
        <p className="mx-auto mt-4 max-w-md text-sm text-muted-foreground">
          Step inside a black marble luxury gallery. Walk in as your own citizen, explore curated pieces on sunlit plinths, and shop the official MEMEX CORP collection.
        </p>
        <button
          onClick={() => setPhase("play")}
          className="mt-8 rounded-sm bg-primary px-9 py-3 text-xs font-medium uppercase tracking-[0.28em] text-primary-foreground transition hover:brightness-110"
        >
          Enter the gallery
        </button>
      </div>
    </div>
  );
}
