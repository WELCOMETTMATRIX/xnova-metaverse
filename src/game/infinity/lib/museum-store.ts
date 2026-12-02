import { create } from "zustand";
import { useMemo } from "react";
import { partition, type Chain, type CollectionInfo, type HallId, type Nft } from "./nft-types";

export type RoomId = "atrium" | HallId;

/** Visitor's avatar settings, chosen before entering. */
export interface Look { color: string; accent: string; size: number; speed: number }
export const DEFAULT_LOOK: Look = { color: "#ffffff", accent: "#ffffff", size: 1, speed: 1 };

interface State {
  nfts: Record<Chain, Nft[]>;
  loading: Record<Chain, boolean>;
  infos: Record<string, CollectionInfo>;
  error: string | null;
  selectedId: string | null;
  hovered: string | null;
  room: RoomId;
  entered: boolean;
  look: Look;
  setLook: (l: Partial<Look>) => void;
  addNfts: (c: Chain, n: Nft[]) => void;
  setLoading: (c: Chain, v: boolean) => void;
  addInfos: (c: Record<string, CollectionInfo>) => void;
  setError: (e: string | null) => void;
  select: (id: string | null) => void;
  setHovered: (id: string | null) => void;
  setRoom: (r: RoomId) => void;
  setEntered: (v: boolean) => void;
}

export const useMuseum = create<State>()((set) => ({
  nfts: { ethereum: [], polygon: [], base: [], wax: [] },
  loading: { ethereum: true, polygon: true, base: true, wax: true },
  infos: {},
  error: null,
  selectedId: null,
  hovered: null,
  room: "atrium",
  entered: false,
  look: DEFAULT_LOOK,
  setLook: (l) => set((s) => ({ look: { ...s.look, ...l } })),
  addNfts: (c, n) =>
    set((s) => {
      const seen = new Set(s.nfts[c].map((x) => x.key));
      return { nfts: { ...s.nfts, [c]: [...s.nfts[c], ...n.filter((x) => !seen.has(x.key))] } };
    }),
  setLoading: (c, v) => set((s) => ({ loading: { ...s.loading, [c]: v } })),
  addInfos: (c) => set((s) => ({ infos: { ...s.infos, ...c } })),
  setError: (error) => set({ error }),
  select: (selectedId) => set({ selectedId }),
  setHovered: (hovered) => set({ hovered }),
  setRoom: (room) => set({ room }),
  setEntered: (entered) => set({ entered }),
}));

/** Works grouped by hall (own creations separated from collected works). */
export function useHalls(): Record<HallId, Nft[]> {
  const nfts = useMuseum((s) => s.nfts);
  const infos = useMuseum((s) => s.infos);
  return useMemo(() => partition(nfts, infos), [nfts, infos]);
}

export function findNft(nfts: Record<Chain, Nft[]>, key: string | null): Nft | null {
  if (!key) return null;
  const chain = key.split(":")[0] as Chain;
  return nfts[chain]?.find((n) => n.key === key) ?? null;
}
