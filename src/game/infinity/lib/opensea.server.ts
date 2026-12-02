import { OWNER, WAX_OWNER, type Chain, type CollectionInfo, type EvmChain, type Nft, type Trade } from "./nft-types";

const API = "https://api.opensea.io/api/v2";
const API_CHAIN: Record<EvmChain, string> = { ethereum: "ethereum", polygon: "matic", base: "base" };
const WAX = "https://wax.api.atomicassets.io";

async function os<T>(path: string): Promise<T> {
  const key = process.env["OPENSEA_API_KEY"];
  if (!key) throw new Error("OpenSea key missing");
  const r = await fetch(`${API}${path}`, { headers: { "X-API-KEY": key, accept: "application/json" } });
  if (!r.ok) {
    console.error("OpenSea", r.status, path, (await r.text()).slice(0, 300));
    throw new Error(`OpenSea ${r.status}`);
  }
  return (await r.json()) as T;
}

async function wax<T>(path: string): Promise<T> {
  const r = await fetch(`${WAX}${path}`, { headers: { accept: "application/json" } });
  if (!r.ok) {
    console.error("AtomicAssets", r.status, path);
    throw new Error(`AtomicAssets ${r.status}`);
  }
  return (await r.json()) as T;
}

const addrCache = new Map<string, string>();
export async function resolveAddress(user: string): Promise<string> {
  if (/^0x[0-9a-fA-F]{40}$/.test(user)) return user.toLowerCase();
  const hit = addrCache.get(user.toLowerCase());
  if (hit) return hit;
  const a = await os<{ address: string }>(`/accounts/${encodeURIComponent(user)}`);
  addrCache.set(user.toLowerCase(), a.address.toLowerCase());
  return a.address.toLowerCase();
}

interface RawNft {
  identifier: string;
  collection: string;
  contract: string;
  name: string | null;
  description: string | null;
  display_image_url?: string | null;
  image_url?: string | null;
  opensea_url: string;
  is_disabled?: boolean;
  is_nsfw?: boolean;
}

export async function listNfts(chain: EvmChain, address: string, cursor?: string): Promise<{ nfts: Nft[]; next: string | null }> {
  const q = new URLSearchParams({ limit: "200" });
  if (cursor) q.set("next", cursor);
  const res = await os<{ nfts: RawNft[]; next?: string | null }>(`/chain/${API_CHAIN[chain]}/account/${address}/nfts?${q}`);
  const nfts = (res.nfts ?? [])
    .filter((n) => !n.is_disabled && !n.is_nsfw)
    .map((n) => ({
      key: `${chain}:${n.contract}:${n.identifier}`,
      chain,
      collKey: n.collection,
      contract: n.contract,
      identifier: n.identifier,
      name: n.name || `${n.collection} #${n.identifier.slice(0, 10)}`,
      collection: n.collection,
      description: (n.description ?? "").slice(0, 600),
      image: n.display_image_url || n.image_url || null,
      url: n.opensea_url,
    }));
  return { nfts, next: res.next || null };
}

interface RawWax {
  asset_id: string;
  name: string | null;
  data: Record<string, unknown>;
  collection: { collection_name: string; name?: string };
}

const CID = /^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{50,})(\/[\w.\-]+)?$/;
function waxImage(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw) return null;
  const s = raw.replace(/^ipfs:\/\//, "").replace(/^https?:\/\/[^/]+\/ipfs\//, "");
  return CID.test(s) ? `/api/img?ipfs=${encodeURIComponent(s)}` : null;
}

export async function listWax(page: number): Promise<{ nfts: Nft[]; next: number | null }> {
  const res = await wax<{ data: RawWax[] }>(`/atomicassets/v1/assets?owner=${WAX_OWNER}&limit=500&page=${page}&order=desc&sort=asset_id`);
  const nfts = res.data.map((a) => {
    const name = (typeof a.data["name"] === "string" && a.data["name"]) || a.name || `Asset #${a.asset_id}`;
    const desc = typeof a.data["description"] === "string" ? a.data["description"] : "";
    return {
      key: `wax:${a.collection.collection_name}:${a.asset_id}`,
      chain: "wax" as const,
      collKey: `wax:${a.collection.collection_name}`,
      contract: "atomicassets",
      identifier: a.asset_id,
      name: String(name).trim(),
      collection: a.collection.collection_name,
      description: desc.slice(0, 600),
      image: waxImage(a.data["img"]),
      url: `https://atomichub.io/explorer/asset/wax-mainnet/${a.asset_id}`,
    };
  });
  return { nfts, next: res.data.length === 500 ? page + 1 : null };
}

const infoCache = new Map<string, CollectionInfo>();

async function openseaInfo(slug: string): Promise<CollectionInfo> {
  const c: CollectionInfo = { collectionName: slug, address: null, username: null, mine: false, floor: null, floorSymbol: null, volume: null, volumeSymbol: null };
  const [col, stats, me] = await Promise.all([
    os<{ name?: string; owner?: string | null }>(`/collections/${encodeURIComponent(slug)}`).catch(() => null),
    os<{ total?: { floor_price?: number; floor_price_symbol?: string; volume?: number; volume_symbol?: string } }>(`/collections/${encodeURIComponent(slug)}/stats`).catch(() => null),
    resolveAddress(OWNER).catch(() => null),
  ]);
  if (col) {
    c.collectionName = col.name || slug;
    c.address = col.owner ? col.owner.toLowerCase() : null;
    c.mine = !!c.address && c.address === me;
  }
  if (stats?.total) {
    c.floor = stats.total.floor_price ?? null;
    c.floorSymbol = stats.total.floor_price_symbol ?? null;
    c.volume = stats.total.volume ?? null;
    c.volumeSymbol = stats.total.volume_symbol ?? null;
  }
  if (c.address) {
    const acc = await os<{ username?: string | null }>(`/accounts/${c.address}`).catch(() => null);
    c.username = acc?.username || null;
  }
  return c;
}

async function waxInfo(name: string): Promise<CollectionInfo> {
  const c: CollectionInfo = { collectionName: name, address: null, username: null, mine: false, floor: null, floorSymbol: "WAX", volume: null, volumeSymbol: "WAX" };
  const [col, sale, stats] = await Promise.all([
    wax<{ data: { author: string; name?: string; authorized_accounts?: string[] } }>(`/atomicassets/v1/collections/${encodeURIComponent(name)}`).catch(() => null),
    wax<{ data: { price: { amount: string; token_precision: number } }[] }>(`/atomicmarket/v1/sales?collection_name=${encodeURIComponent(name)}&state=1&sort=price&order=asc&limit=1&symbol=WAX`).catch(() => null),
    wax<{ data: { result?: { volume?: string } | null } }>(`/atomicmarket/v1/stats/collections/${encodeURIComponent(name)}?symbol=WAX`).catch(() => null),
  ]);
  if (col?.data) {
    c.collectionName = col.data.name || name;
    c.address = col.data.author;
    c.username = col.data.author;
    c.mine = col.data.author === WAX_OWNER;
  }
  const p = sale?.data[0]?.price;
  if (p) c.floor = Number(p.amount) / 10 ** p.token_precision;
  const v = stats?.data.result?.volume;
  if (v) c.volume = Number(v) / 1e8;
  return c;
}

export async function getCollectionInfo(key: string): Promise<CollectionInfo> {
  const hit = infoCache.get(key);
  if (hit) return hit;
  const c = key.startsWith("wax:") ? await waxInfo(key.slice(4)) : await openseaInfo(key);
  infoCache.set(key, c);
  return c;
}

interface RawEvent {
  event_timestamp: number;
  payment?: { quantity: string; decimals: number; symbol: string } | null;
  nft?: { identifier: string; name?: string | null } | null;
  buyer?: string;
  seller?: string;
}
interface RawSale {
  updated_at_time: string;
  price?: { amount: string; token_precision: number; token_symbol: string };
  assets?: { asset_id: string; name?: string }[];
  buyer?: string;
  seller?: string;
}

function fromEvents(evs: RawEvent[]): Trade[] {
  return evs
    .filter((e) => e.payment)
    .map((e) => ({
      time: e.event_timestamp * 1000,
      price: Number(e.payment!.quantity) / 10 ** e.payment!.decimals,
      symbol: e.payment!.symbol,
      name: e.nft?.name || (e.nft ? `#${e.nft.identifier.slice(0, 10)}` : ""),
      buyer: e.buyer ?? "",
      seller: e.seller ?? "",
    }))
    .filter((t) => Number.isFinite(t.price));
}
function fromSales(s: RawSale[]): Trade[] {
  return s
    .filter((x) => x.price)
    .map((x) => ({
      time: Number(x.updated_at_time),
      price: Number(x.price!.amount) / 10 ** x.price!.token_precision,
      symbol: x.price!.token_symbol,
      name: x.assets?.[0]?.name ?? "",
      buyer: x.buyer ?? "",
      seller: x.seller ?? "",
    }));
}

const tradeCache = new Map<string, { at: number; v: { item: Trade[]; collection: Trade[] } }>();
export async function listTrades(n: { chain: Chain; collKey: string; contract: string; identifier: string }): Promise<{ item: Trade[]; collection: Trade[] }> {
  const ck = `${n.collKey}|${n.contract}|${n.identifier}`;
  const hit = tradeCache.get(ck);
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit.v;
  let v: { item: Trade[]; collection: Trade[] };
  if (n.chain === "wax") {
    const coll = n.collKey.slice(4);
    const [item, collection] = await Promise.all([
      wax<{ data: RawSale[] }>(`/atomicmarket/v1/sales?state=3&asset_id=${encodeURIComponent(n.identifier)}&sort=updated&order=desc&limit=30`).then((r) => fromSales(r.data)).catch(() => []),
      wax<{ data: RawSale[] }>(`/atomicmarket/v1/sales?state=3&collection_name=${encodeURIComponent(coll)}&sort=updated&order=desc&limit=60`).then((r) => fromSales(r.data)).catch(() => []),
    ]);
    v = { item, collection };
  } else {
    const ch = API_CHAIN[n.chain];
    const [item, collection] = await Promise.all([
      os<{ asset_events: RawEvent[] }>(`/events/chain/${ch}/contract/${n.contract}/nfts/${encodeURIComponent(n.identifier)}?event_type=sale&limit=30`).then((r) => fromEvents(r.asset_events ?? [])).catch(() => []),
      os<{ asset_events: RawEvent[] }>(`/events/collection/${encodeURIComponent(n.collKey)}?event_type=sale&limit=60`).then((r) => fromEvents(r.asset_events ?? [])).catch(() => []),
    ]);
    v = { item, collection };
  }
  if (tradeCache.size > 300) tradeCache.clear();
  tradeCache.set(ck, { at: Date.now(), v });
  return v;
}
