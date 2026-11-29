import { create } from "zustand";

export type RoomId = "atrium" | "men" | "women" | "accessories";

interface State {
  selectedId: string | null;
  hovered: string | null;
  room: RoomId;
  entered: boolean;
  select: (id: string | null) => void;
  setHovered: (name: string | null) => void;
  setRoom: (r: RoomId) => void;
  setEntered: (v: boolean) => void;
}

/** Boutique floor state only; products come from the live store catalog and the bag is the shared cart. */
export const useBoutique = create<State>()((set) => ({
  selectedId: null,
  hovered: null,
  room: "atrium",
  entered: false,
  select: (selectedId) => set({ selectedId }),
  setHovered: (hovered) => set({ hovered }),
  setRoom: (room) => set({ room }),
  setEntered: (entered) => set({ entered }),
}));
