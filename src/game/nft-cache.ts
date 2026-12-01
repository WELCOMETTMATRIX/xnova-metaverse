/**
 * Optional response cache for public NFT metadata.
 *
 * Some runtimes expose the `caches` global but throw when it is opened
 * ("CacheStorage is not available in this context"), so every cache step is
 * guarded: a missing or broken CacheStorage must never fail an OpenSea lookup.
 */
const CACHE_NAME = "xnova-public-nft-metadata";

export async function safeCache(): Promise<Cache | null> {
  try {
    if (typeof caches === "undefined") return null;
    return await caches.open(CACHE_NAME);
  } catch {
    return null;
  }
}

export async function cacheMatch(cache: Cache | null, request: Request): Promise<Response | undefined> {
  try {
    return await cache?.match(request);
  } catch {
    return undefined;
  }
}

export async function cachePut(cache: Cache | null, request: Request, response: Response): Promise<void> {
  try {
    await cache?.put(request, response);
  } catch {
    // Caching is an optimisation only; losing it must not break the request.
  }
}
