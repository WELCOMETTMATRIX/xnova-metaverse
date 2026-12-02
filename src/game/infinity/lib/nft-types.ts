export const CHAINS = ["ethereum", "polygon", "base", "wax"] as const;
export type Chain = (typeof CHAINS)[number];
export const EVM_CHAINS = ["ethereum", "polygon", "base"] as const;
export type EvmChain = (typeof EVM_CHAINS)[number];

/** Rooms: one hall per chain for collected works, plus a hall for the owner's own creations. */
export const HALLS = ["creations", "ethereum", "polygon", "wax", "base"] as const;
export type HallId = (typeof HALLS)[number];

export const CHAIN_LABEL: Record<Chain, string> = { ethereum: "Ethereum", polygon: "Polygon", base: "Base", wax: "WAX" };
export const HALL_LABEL: Record<HallId, string> = { creations: "My Creations", ...CHAIN_LABEL };

export const OWNER = "WELCOMETTMATRIX";
export const WAX_OWNER = "d5jnk.c.wam";

export interface Nft {
  key: string;
  chain: Chain;
  /** Lookup key for CollectionInfo: OpenSea slug, or "wax:<collection>". */
  collKey: string;
  contract: string;
  identifier: string;
  name: string;
  collection: string;
  description: string;
  image: string | null;
  url: string;
}

export interface CollectionInfo {
  collectionName: string;
  /** Creator wallet (OpenSea collection owner / WAX collection author). */
  address: string | null;
  username: string | null;
  /** True when the museum owner created this collection. */
  mine: boolean;
  floor: number | null;
  floorSymbol: string | null;
  volume: number | null;
  volumeSymbol: string | null;
}

export function creatorLabel(c: CollectionInfo | undefined): string {
  if (!c) return "Loading creator…";
  if (c.username) return c.username;
  if (c.address) return c.address.startsWith("0x") ? `${c.address.slice(0, 6)}…${c.address.slice(-4)}` : c.address;
  return "Unknown creator";
}

export function formatAmount(v: number | null, sym: string | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  const d = v >= 100 ? 0 : v >= 1 ? 2 : v >= 0.001 ? 4 : 7;
  return `${v.toLocaleString("en-US", { maximumFractionDigits: d })} ${sym ?? ""}`.trim();
}

/** Which hall a work hangs in: own creations are separated from collected works. */
export function hallOf(n: Nft, info: CollectionInfo | undefined): HallId {
  return info?.mine ? "creations" : n.chain;
}

export function partition(all: Record<Chain, Nft[]>, infos: Record<string, CollectionInfo>): Record<HallId, Nft[]> {
  const out: Record<HallId, Nft[]> = { creations: [], ethereum: [], polygon: [], base: [], wax: [] };
  for (const c of CHAINS) for (const n of all[c]) out[hallOf(n, infos[n.collKey])].push(n);
  return out;
}

/** Gallery hall length (metres) needed to hang n works, two walls, 3 m apart. */
export function hallLength(n: number): number {
  return Math.max(25, Math.ceil(n / 2) * 3 + 8);
}

/** One completed sale. */
export interface Trade {
  time: number;
  price: number;
  symbol: string;
  name: string;
  buyer: string;
  seller: string;
}
