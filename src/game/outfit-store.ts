import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { GlassesId, HatId } from "./accessories";

/** Human outfit colours (null = original) plus hats and glasses. Chosen on the phone; kept in this browser. */
type Outfit = {
  top: string | null; bottom: string | null; hat: HatId; glasses: GlassesId; hatColor: string;
  setTop: (hex: string | null) => void; setBottom: (hex: string | null) => void;
  setHat: (h: HatId) => void; setGlasses: (g: GlassesId) => void; setHatColor: (c: string) => void;
};

export const useOutfit = create<Outfit>()(
  persist((set) => ({
    top: null, bottom: null, hat: "none", glasses: "none", hatColor: "#1f2430",
    setTop: (top) => set({ top }), setBottom: (bottom) => set({ bottom }),
    setHat: (hat) => set({ hat }), setGlasses: (glasses) => set({ glasses }), setHatColor: (hatColor) => set({ hatColor }),
  }), { name: "xnova-outfit" }),
);
