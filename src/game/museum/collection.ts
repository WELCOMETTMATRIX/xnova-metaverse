import uris from "./memexcorp-uris.json";

export const CONTRACT = "0xa41992ad661e48c06931493e94f25816c3f1b4dd";
export const ARWEAVE_IDS: string[] = uris;
export const TOTAL_ARTWORKS = ARWEAVE_IDS.length;
export const WING_SIZE = 20;
export const WING_COUNT = Math.ceil(TOTAL_ARTWORKS / WING_SIZE);

const ARWEAVE_GATEWAYS = ["https://turbo-gateway.com", "https://arweave.ar.io", "https://arweave.net"];
const mediaCache = new Map<string, Promise<string>>();

/** Keep metadata and image bytes on the same bounded queue, with gateway failover. */
async function fetchArweave<T>(id: string, read: (response: Response) => Promise<T>): Promise<T> {
  for (const gateway of ARWEAVE_GATEWAYS) {
    try {
      const response = await fetch(`${gateway}/${id}`, { signal: AbortSignal.timeout(15_000) });
      if (!response.ok) throw new Error(`NFT storage returned ${response.status}`);
      return await read(response);
    } catch {
      // A gateway can rate-limit, time out, or return an invalid payload; try the next one.
    }
  }
  throw new Error("NFT storage is temporarily unavailable");
}

async function loadImage(uri: string | null): Promise<string | null> {
  if (!uri) return null;
  const url = new URL(uri);
  if (url.hostname !== "arweave.net" && !url.hostname.endsWith(".arweave.net")) return uri;
  const id = url.pathname.slice(1);
  const cached = mediaCache.get(id);
  if (cached) return cached;
  const pending = fetchArweave(id, async (response) => {
    const blob = await response.blob();
    if (!blob.type.startsWith("image/")) throw new Error("NFT storage returned non-image data");
    return URL.createObjectURL(blob);
  });
  mediaCache.set(id, pending);
  try { return await pending; } catch (error) { mediaCache.delete(id); throw error; }
}

export type Artwork = {
  id: number;
  name: string;
  description: string;
  image: string | null;
  animation: string | null;
};

/** Strips decorative combining marks and fancy Unicode letters so titles read cleanly. */
export function cleanText(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u0483-\u0489\u1ab0-\u1aff\u20d0-\u20ff]/g, "")
    .normalize("NFKC")
    .replace(/_+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolveUri(u: unknown): string | null {
  if (typeof u !== "string" || !u) return null;
  if (u.startsWith("ipfs://")) return `https://ipfs.io/ipfs/${u.slice(7).replace(/^ipfs\//, "")}`;
  if (u.startsWith("ar://")) return `https://arweave.net/${u.slice(5)}`;
  return u;
}

export function wingIds(wing: number): number[] {
  const start = wing * WING_SIZE;
  const end = Math.min(start + WING_SIZE, TOTAL_ARTWORKS);
  return Array.from({ length: Math.max(0, end - start) }, (_, i) => start + i);
}

// Arweave rate-limits bursts, so metadata loads a few at a time.
let active = 0;
const waiting: (() => void)[] = [];
async function limited<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= 4) await new Promise<void>((r) => waiting.push(r));
  active++;
  try { return await fn(); } finally { active--; waiting.shift()?.(); }
}

export function fetchArtwork(id: number): Promise<Artwork> {
  return limited(() => loadArtwork(id));
}

async function loadArtwork(id: number): Promise<Artwork> {
  const ar = ARWEAVE_IDS[id];
  const fallback: Artwork = { id, name: `MEMEXCORP #${id}`, description: "", image: null, animation: null };
  if (!ar) return fallback;
  const m = await fetchArweave(ar, async (response) => {
    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid NFT metadata");
    return data as Record<string, unknown>;
  });
  const name = typeof m["name"] === "string" ? cleanText(m["name"]) : "";
  return {
    id,
    name: name || fallback.name,
    description: typeof m["description"] === "string" ? cleanText(m["description"]) : "",
    image: await loadImage(resolveUri(m["image"])),
    animation: resolveUri(m["animation_url"]),
  };
}

export const openseaUrl = (id: number) => `https://opensea.io/assets/matic/${CONTRACT}/${id}`;
export const polygonscanUrl = (id: number) => `https://polygonscan.com/token/${CONTRACT}?a=${id}`;
