import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CHAINS, EVM_CHAINS, OWNER, type CollectionInfo, type Nft, type Trade } from "./nft-types";
import { getCollectionInfo, listNfts, listTrades, listWax, resolveAddress } from "./opensea.server";

export const getHoldings = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ chain: z.enum(EVM_CHAINS), owner: z.string().regex(/^(0x[a-fA-F0-9]{40}|[\w.-]{2,64})$/).optional(), cursor: z.string().max(500).optional() }).parse(d))
  .handler(async ({ data }): Promise<{ nfts: Nft[]; next: string | null; error?: string }> => {
    try {
      const address = data.owner && /^0x[a-fA-F0-9]{40}$/.test(data.owner) ? data.owner.toLowerCase() : await resolveAddress(data.owner ?? OWNER);
      return await listNfts(data.chain, address, data.cursor);
    } catch {
      return { nfts: [], next: null, error: "Could not load NFTs from OpenSea right now." };
    }
  });

export const getWaxHoldings = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ page: z.number().int().min(1).max(20) }).parse(d))
  .handler(async ({ data }): Promise<{ nfts: Nft[]; next: number | null; error?: string }> => {
    try {
      return await listWax(data.page);
    } catch {
      return { nfts: [], next: null, error: "Could not load WAX NFTs right now." };
    }
  });

export const getCollections = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ keys: z.array(z.string().min(1).max(200)).max(20) }).parse(d))
  .handler(async ({ data }): Promise<Record<string, CollectionInfo>> => {
    const out: Record<string, CollectionInfo> = {};
    const results = await Promise.all(data.keys.map((k) => getCollectionInfo(k)));
    data.keys.forEach((k, i) => (out[k] = results[i]!));
    return out;
  });

export const getTrades = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ chain: z.enum(CHAINS), collKey: z.string().min(1).max(200), contract: z.string().max(200), identifier: z.string().min(1).max(200) }).parse(d),
  )
  .handler(async ({ data }): Promise<{ item: Trade[]; collection: Trade[]; error?: string }> => {
    try {
      return await listTrades(data);
    } catch {
      return { item: [], collection: [], error: "Could not load trades right now." };
    }
  });
