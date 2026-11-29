import { create } from "zustand";

export const player = { x: 0, y: 0, z: 18, vy: 0, yaw: Math.PI, camYaw: 0, camPitch: 0.35, camDist: 7, speed: 0 };
export const input = { f: 0, r: 0, sprint: false, jump: false, joyX: 0, joyY: 0 };

type UI = {
  phase: "intro" | "play";
  nearest: string | null;
  openProduct: string | null;
  panel: null | "cart" | "catalog" | "map" | "style" | "settings";
  shadows: boolean;
  setPhase: (p: UI["phase"]) => void;
  setNearest: (id: string | null) => void;
  open: (id: string | null) => void;
  setPanel: (p: UI["panel"]) => void;
  toggleShadows: () => void;
};
export const useUI = create<UI>()((set) => ({
  phase: "intro", nearest: null, openProduct: null, panel: null, shadows: true,
  setPhase: (phase) => set({ phase }),
  setNearest: (nearest) => set({ nearest }),
  open: (openProduct) => set({ openProduct }),
  setPanel: (panel) => set({ panel }),
  toggleShadows: () => set((s) => ({ shadows: !s.shadows })),
}));
