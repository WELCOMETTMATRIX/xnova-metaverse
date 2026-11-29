import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Character = "boy" | "girl";

export const OUTFIT_COLORS = [
  { name: "Ivory", hex: "#ece6da" },
  { name: "Charcoal", hex: "#3a3c42" },
  { name: "Navy", hex: "#2f3f6b" },
  { name: "Sage", hex: "#8fa58a" },
  { name: "Champagne", hex: "#d4b06a" },
  { name: "Blush", hex: "#e3a9a6" },
  { name: "Camel", hex: "#c49a6c" },
  { name: "Burgundy", hex: "#7e2f3b" },
  { name: "Sky", hex: "#8fb5d9" },
  { name: "Espresso", hex: "#4a372d" },
] as const;

type Appearance = {
  character: Character;
  top: string | null; // null = original outfit
  bottom: string | null;
  setCharacter: (c: Character) => void;
  setTop: (hex: string | null) => void;
  setBottom: (hex: string | null) => void;
};

export const useAppearance = create<Appearance>()(
  persist(
    (set) => ({
      character: "boy", top: null, bottom: null,
      setCharacter: (character) => set({ character }),
      setTop: (top) => set({ top }),
      setBottom: (bottom) => set({ bottom }),
    }),
    { name: "holomall-avatar", skipHydration: true },
  ),
);

/**
 * Which garment a texel of the character's colour sheet belongs to.
 * Matches the exact palette of the Kenney male-b / female-b models; skin, hair and shoes return null.
 */
export function garmentOf(character: Character, r: number, g: number, b: number): "top" | "bottom" | null {
  if (b > r + 40 && b > g + 40) return "bottom"; // blue (boy) / purple (girl) trousers
  if (character === "boy" && r > 200 && g < 110) return "top"; // red-orange tee
  if (character === "girl" && r - b > 105 && g > 155) return "top"; // yellow top
  return null;
}

/** Parse #rrggbb and apply subtle shading from the original texel luminance. */
export function tintTexel(r: number, g: number, b: number, hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const tr = parseInt(clean.slice(0, 2), 16);
  const tg = parseInt(clean.slice(2, 4), 16);
  const tb = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const shade = 0.8 + 0.3 * lum;
  return [
    Math.min(255, Math.round(tr * shade)),
    Math.min(255, Math.round(tg * shade)),
    Math.min(255, Math.round(tb * shade)),
  ];
}
