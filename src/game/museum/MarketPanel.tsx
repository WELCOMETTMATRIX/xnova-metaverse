import { ExternalLink } from "lucide-react";
import { formatUsd, LINKS, XNOVA_MINT, type Market } from "./market";
import { toast } from "sonner";

export function MarketPanel({ market, error }: { market: Market | undefined; error: boolean }) {
  const stats: [string, string][] = market
    ? [
        ["Price", formatUsd(market.priceUsd)],
        ["Market cap", formatUsd(market.fdvUsd)],
        ["Liquidity", formatUsd(market.liquidityUsd)],
        ["Volume 24h", formatUsd(market.volume24h)],
        ["Buys / Sells 24h", `${market.buys24h} / ${market.sells24h}`],
        ["Bonding curve", market.graduation !== null ? `${market.graduation.toFixed(1)}%` : "—"],
      ]
    : [];
  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
      {error && <p className="text-sm text-destructive">Live market data is unavailable right now.</p>}
      {market && (
        <div className="grid grid-cols-3 gap-2">
          {(["h1", "h6", "h24"] as const).map((k) => {
            const v = market.change[k];
            return (
              <div key={k} className="rounded-md bg-secondary p-2 text-center">
                <p className="text-xs uppercase text-muted-foreground">{k}</p>
                <p className={`font-semibold ${v >= 0 ? "text-up" : "text-down"}`}>{v >= 0 ? "+" : ""}{v.toFixed(2)}%</p>
              </div>
            );
          })}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-md border border-border p-3">
            <p className="text-xs text-muted-foreground">{k}</p>
            <p className="font-semibold">{v}</p>
          </div>
        ))}
      </div>
      {market?.pool && (
        <iframe
          title="XNOVA chart"
          className="h-[420px] w-full rounded-md border border-border"
          src={`https://www.geckoterminal.com/solana/pools/${market.pool}?embed=1&info=0&swaps=1&grayscale=0&light_chart=0`}
          allow="clipboard-write"
        />
      )}
      <div className="grid grid-cols-2 gap-2">
        {([["Buy on pump.fun", LINKS.pump], ["Swap on Jupiter", LINKS.jupiter], ["DexScreener", LINKS.dexscreener], ["Solscan", LINKS.solscan]] as const).map(([l, h]) => (
          <a key={l} href={h} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1 rounded-md bg-secondary px-3 py-2 text-sm font-medium hover:bg-accent">
            {l} <ExternalLink className="size-3" />
          </a>
        ))}
      </div>
      <button
        className="w-full break-all rounded-md border border-dashed border-border p-2 text-left text-xs text-muted-foreground hover:text-foreground"
        onClick={() => { void navigator.clipboard.writeText(XNOVA_MINT); toast.success("Contract address copied"); }}
      >
        CA: {XNOVA_MINT}
      </button>
    </div>
  );
}
