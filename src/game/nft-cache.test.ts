import { afterEach, describe, expect, it } from "vitest";
import { cacheMatch, cachePut, safeCache } from "./nft-cache";

const original = Object.getOwnPropertyDescriptor(globalThis, "caches");

function restoreCaches() {
  if (original) Object.defineProperty(globalThis, "caches", original);
  else delete (globalThis as { caches?: unknown }).caches;
}

afterEach(restoreCaches);

describe("nft metadata cache", () => {
  it("returns null when CacheStorage throws on open", async () => {
    Object.defineProperty(globalThis, "caches", {
      configurable: true,
      value: { open: () => { throw new Error("CacheStorage is not available in this context"); } },
    });
    await expect(safeCache()).resolves.toBeNull();
  });

  it("returns null when CacheStorage is missing", async () => {
    delete (globalThis as { caches?: unknown }).caches;
    await expect(safeCache()).resolves.toBeNull();
  });

  it("opens the cache when the runtime supports it", async () => {
    let openedName = "";
    const fake = {} as unknown as Cache;
    Object.defineProperty(globalThis, "caches", {
      configurable: true,
      value: { open: async (name: string) => { openedName = name; return fake; } },
    });
    const opened = await safeCache();
    expect(opened).toBe(fake);
    expect(openedName).toBe("xnova-public-nft-metadata");
  });

  it("never rejects when a cached lookup or write fails", async () => {
    const broken = {
      match: () => { throw new Error("match unavailable"); },
      put: () => { throw new Error("put unavailable"); },
    } as unknown as Cache;
    const request = new Request("https://api.opensea.io/api/v2/chain/ethereum/contract/0x1/nfts/1");
    await expect(cacheMatch(broken, request)).resolves.toBeUndefined();
    await expect(cachePut(broken, request, new Response("{}"))).resolves.toBeUndefined();
  });
});
