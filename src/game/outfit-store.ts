import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Human citizen outfit colours (null = original). Chosen in the phone's Robot screen; kept in this browser. */
type Outfit = { top: string | null; bottom: string | null; setTop: (hex: string | null) => void; setBottom: (hex: string | null) => void };

export const useOutfit = create<Outfit>()(
  persist((set) => ({ top: null, bottom: null, setTop: (top) => set({ top }), setBottom: (bottom) => set({ bottom }) }), { name: "xnova-outfit" }),
);
