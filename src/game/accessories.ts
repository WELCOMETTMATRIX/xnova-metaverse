// Hats and glasses a citizen can wear. Pure data + validation (shared by the phone, avatars and the network packet).
export const HATS = [
  { id: "none", label: "None", icon: "🚫" },
  { id: "cap", label: "Cap", icon: "🧢" },
  { id: "beanie", label: "Beanie", icon: "🧶" },
  { id: "tophat", label: "Top hat", icon: "🎩" },
  { id: "cowboy", label: "Cowboy", icon: "🤠" },
  { id: "crown", label: "Crown", icon: "👑" },
  { id: "party", label: "Party", icon: "🥳" },
  { id: "halo", label: "Halo", icon: "😇" },
] as const;
export const GLASSES = [
  { id: "none", label: "None", icon: "🚫" },
  { id: "round", label: "Round", icon: "👓" },
  { id: "shades", label: "Shades", icon: "🕶️" },
  { id: "visor", label: "Neon visor", icon: "🥽" },
  { id: "heart", label: "Hearts", icon: "💖" },
] as const;
export type HatId = (typeof HATS)[number]["id"];
export type GlassesId = (typeof GLASSES)[number]["id"];
export const HAT_COLORS = ["#1f2430", "#c0392b", "#2e86de", "#27ae60", "#f5c542", "#8e44ad", "#f2f2f2", "#e67e22"];
export const isHat = (v: unknown): v is HatId => HATS.some((h) => h.id === v);
export const isGlasses = (v: unknown): v is GlassesId => GLASSES.some((g) => g.id === v);

/** Random look for the "Surprise me" button. `r` is injectable for tests. */
export function surprise(r: () => number = Math.random) {
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length) % a.length] as T;
  return { hat: pick(HATS.slice(1)).id as HatId, glasses: pick(GLASSES).id as GlassesId, hatColor: pick(HAT_COLORS) };
}
