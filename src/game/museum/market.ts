export const XNOVA_MINT = "9RwukCBfqoXb4XaqDvchKs8LhSmbbdcVik1S9h47pump";
const GT = "https://api.geckoterminal.com/api/v2/networks/solana";

export type Market = {
  pool: string;
  priceUsd: number;
  fdvUsd: number;
  liquidityUsd: number;
  volume24h: number;
  change: { h1: number; h6: number; h24: number };
  buys24h: number;
  sells24h: number;
  graduation: number | null;
};

const num = (v: unknown) => {
  const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : 0;
};

type GtPool = { attributes: Record<string, unknown> };

export async function fetchMarket(): Promise<Market> {
  const [poolsRes, tokenRes] = await Promise.all([
    fetch(`${GT}/tokens/${XNOVA_MINT}/pools`),
    fetch(`${GT}/tokens/${XNOVA_MINT}`),
  ]);
  if (!poolsRes.ok) throw new Error("Market data unavailable");
  const pools = ((await poolsRes.json()) as { data: GtPool[] }).data ?? [];
  const best = [...pools].sort((a, b) => num(b.attributes["reserve_in_usd"]) - num(a.attributes["reserve_in_usd"]))[0];
  if (!best) throw new Error("No XNOVA pool found");
  const a = best.attributes;
  const pc = (a["price_change_percentage"] ?? {}) as Record<string, unknown>;
  const tx = ((a["transactions"] ?? {}) as Record<string, Record<string, unknown>>)["h24"] ?? {};
  const vol = (a["volume_usd"] ?? {}) as Record<string, unknown>;
  let graduation: number | null = null;
  if (tokenRes.ok) {
    const t = (await tokenRes.json()) as { data?: { attributes?: Record<string, unknown> } };
    const lp = t.data?.attributes?.["launchpad_details"] as Record<string, unknown> | undefined;
    if (lp) graduation = num(lp["graduation_percentage"]);
  }
  return {
    pool: String(a["address"] ?? ""),
    priceUsd: num(a["base_token_price_usd"]),
    fdvUsd: num(a["fdv_usd"]),
    liquidityUsd: num(a["reserve_in_usd"]),
    volume24h: num(vol["h24"]),
    change: { h1: num(pc["h1"]), h6: num(pc["h6"]), h24: num(pc["h24"]) },
    buys24h: num(tx["buys"]),
    sells24h: num(tx["sells"]),
    graduation,
  };
}

export async function fetchCandles(pool: string): Promise<number[]> {
  const res = await fetch(`${GT}/pools/${pool}/ohlcv/hour?aggregate=1&limit=96`);
  if (!res.ok) return [];
  const j = (await res.json()) as { data?: { attributes?: { ohlcv_list?: number[][] } } };
  const list = j.data?.attributes?.ohlcv_list ?? [];
  return list.map((c) => c[4] ?? 0).reverse();
}

export function formatUsd(n: number): string {
  if (n === 0) return "$0";
  if (n < 0.0001) {
    const s = n.toFixed(12);
    const m = /^0\.(0+)(\d{4})/.exec(s);
    if (m && m[1] && m[2]) return `$0.0${subscript(m[1].length)}${m[2]}`;
  }
  if (n < 1) return `$${n.toPrecision(4)}`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(2)}K`;
  return `$${n.toFixed(2)}`;
}

function subscript(n: number) {
  return String(n).split("").map((d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)] ?? d).join("");
}

export const LINKS = {
  pump: `https://pump.fun/coin/${XNOVA_MINT}`,
  dexscreener: `https://dexscreener.com/solana/${XNOVA_MINT}`,
  jupiter: `https://jup.ag/swap/SOL-${XNOVA_MINT}`,
  solscan: `https://solscan.io/token/${XNOVA_MINT}`,
};
