import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { mediaUrl, modelUrl, nftLocation, type Nft } from "./nft";
import { FEATURED_NFT_URLS } from "./nft-data";
import { FEATURED_MODELS } from "./nft-models";
import { cacheMatch, cachePut, safeCache } from "./nft-cache";

type RawNft = { name?: string; image_url?: string; display_image_url?: string; animation_url?: string; display_animation_url?: string; metadata_url?: string; identifier?: string; opensea_url?: string; contract?: string; chain?: string };
async function resolveModel(item: RawNft, url: string): Promise<string> {
  const hosted = FEATURED_MODELS[url];
  if (hosted) return hosted;
  const direct = modelUrl(item.animation_url) || modelUrl(item.display_animation_url);
  if (direct) return direct;
  const metadata = mediaUrl(item.metadata_url);
  if (!metadata) return "";
  const host = new URL(metadata).hostname;
  // Metadata fetches are limited to known public gateways, never arbitrary user hosts.
  if (!["api.opensea.io", "ipfs.io", "arweave.net"].includes(host)) return "";
  try {
    const r = await fetch(metadata, { signal: AbortSignal.timeout(8000), redirect: "error" });
    if (!r.ok) return "";
    const raw = await r.json() as { animation_url?: string; model_url?: string };
    return modelUrl(raw.animation_url) || modelUrl(raw.model_url);
  } catch { return ""; }
}
async function openseaRead(path: string, key: string): Promise<Response> {
  const request = new Request(`https://api.opensea.io/api/v2/${path}`);
  const cache = await safeCache();
  const cached = await cacheMatch(cache, request);
  if (cached) return cached;
  const response = await fetch(request, { headers: { "x-api-key": key, accept: "application/json" }, signal: AbortSignal.timeout(15000) });
  if (response.ok && cache) {
    const safe = new Response(await response.clone().text(), { headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" } });
    await cachePut(cache, request, safe);
  }
  return response;
}
async function readNft(url: string, key: string): Promise<Nft> {
  const location = nftLocation(url);
  if (!location) throw new Error("Enter an OpenSea NFT item link, including chain, contract and token ID.");
  const response = await openseaRead(`chain/${location.chain}/contract/${location.contract}/nfts/${location.token}`, key);
  if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? "OpenSea rejected the API key." : response.status === 429 ? "OpenSea is busy. Try again shortly." : "OpenSea couldn't find this NFT.");
  const raw = await response.json() as { nft?: RawNft };
  const item = raw.nft;
  if (!item) throw new Error("NFT not found");
  return { ...location, name: (item.name || `NFT #${location.token.slice(-8)}`).slice(0, 120), image: mediaUrl(item.display_image_url || item.image_url), model: await resolveModel(item, url), url };
}
export const searchNfts = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((data: unknown) => z.object({ query: z.string().trim().min(1).max(400) }).parse(data)).handler(async ({ data }) => {
  const key = process.env["OPENSEA_API_KEY"];
  if (!key) throw new Error("OpenSea isn't connected yet.");
  if (nftLocation(data.query)) return [await readNft(data.query, key)];
  if (!/^[a-z0-9_-]{1,100}$/i.test(data.query)) throw new Error("Enter a collection slug or an OpenSea NFT item link.");
  const r = await openseaRead(`collection/${encodeURIComponent(data.query)}/nfts?limit=20`, key);
  if (!r.ok) throw new Error(r.status === 429 ? "OpenSea is busy. Try again shortly." : "Collection not found or OpenSea key rejected.");
  const raw = await r.json() as { nfts?: RawNft[] };
  const items = await Promise.all((raw.nfts ?? []).map(async (n): Promise<Nft | null> => {
    const url = n.opensea_url ?? "", location = nftLocation(url);
    if (!location) return null;
    return { ...location, name: (n.name || `NFT #${n.identifier}`).slice(0, 120), image: mediaUrl(n.display_image_url || n.image_url), model: await resolveModel(n, url), url };
  }));
  return items.filter((n): n is Nft => n !== null);
});
export const featuredNfts = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["OPENSEA_API_KEY"];
  if (!key) return { items: [] as Nft[], error: "OpenSea isn't connected yet." };
  const items: Nft[] = [];
  let error = "";
  for (let i = 0; i < FEATURED_NFT_URLS.length; i += 4) {
    const batch = await Promise.all(FEATURED_NFT_URLS.slice(i, i + 4).map(async (url) => { try { return await readNft(url, key); } catch (e) { error = e instanceof Error ? e.message : "NFT unavailable"; return null; } }));
    for (const item of batch) if (item) items.push(item);
    if (!items.length && error.includes("key")) break;
  }
  return { items, error };
});