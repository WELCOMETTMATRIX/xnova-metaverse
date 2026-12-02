import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { getTrades } from "./lib/opensea.functions";
import { formatAmount, type Nft, type Trade } from "./lib/nft-types";

const short = (a: string) => (a.startsWith("0x") ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);
const day = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" });

/** Price-over-time line chart of sales (oldest left). */
function Chart({ trades }: { trades: Trade[] }) {
  const pts = [...trades].sort((a, b) => a.time - b.time);
  if (pts.length < 2) return <p className="py-6 text-center text-xs text-muted-foreground">Not enough sales to chart yet.</p>;
  const W = 320, H = 110, P = 6;
  const t0 = pts[0]!.time, t1 = pts[pts.length - 1]!.time || t0 + 1;
  const max = Math.max(...pts.map((p) => p.price)), min = Math.min(...pts.map((p) => p.price));
  const x = (t: number) => P + ((t - t0) / Math.max(1, t1 - t0)) * (W - 2 * P);
  const y = (v: number) => H - P - ((v - min) / Math.max(1e-12, max - min)) * (H - 2 * P);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(p.time).toFixed(1)},${y(p.price).toFixed(1)}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-28 w-full text-primary" role="img" aria-label="Sale price chart">
        <path d={`${line} L${x(t1)},${H} L${x(t0)},${H} Z`} fill="currentColor" opacity={0.12} />
        <path d={line} fill="none" stroke="currentColor" strokeWidth={1.5} />
        {pts.map((p, i) => <circle key={i} cx={x(p.time)} cy={y(p.price)} r={2} fill="currentColor" />)}
      </svg>
      <div className="flex justify-between text-[10px] text-muted-foreground">
        <span>{day(t0)}</span>
        <span>high {formatAmount(max, pts[0]!.symbol)} · low {formatAmount(min, pts[0]!.symbol)}</span>
        <span>{day(t1)}</span>
      </div>
    </div>
  );
}

export function Trades({ nft }: { nft: Nft }) {
  const fetchTrades = useServerFn(getTrades);
  const [data, setData] = useState<{ item: Trade[]; collection: Trade[] } | null>(null);
  const [tab, setTab] = useState<"collection" | "item">("collection");
  useEffect(() => {
    let live = true;
    setData(null);
    fetchTrades({ data: { chain: nft.chain, collKey: nft.collKey, contract: nft.contract, identifier: nft.identifier } })
      .then((r) => live && setData(r))
      .catch(() => live && setData({ item: [], collection: [] }));
    return () => {
      live = false;
    };
  }, [nft.key, nft.chain, nft.collKey, nft.contract, nft.identifier, fetchTrades]);
  const list = data ? data[tab] : [];
  return (
    <section className="mt-6 border-t border-primary/20 pt-5" aria-label="Sales history">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Sales & trades</h3>
        <div className="flex gap-1">
          {(["collection", "item"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-sm px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] ${tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {t === "collection" ? "Collection" : "This work"}
            </button>
          ))}
        </div>
      </div>
      {!data ? (
        <p className="flex items-center gap-2 py-6 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading trades…</p>
      ) : (
        <>
          <div className="mt-3"><Chart trades={list} /></div>
          <ul className="mt-3 max-h-48 space-y-1.5 overflow-y-auto text-xs">
            {list.length === 0 && <li className="text-muted-foreground">No sales recorded.</li>}
            {list.map((t, i) => (
              <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <span className="min-w-0 truncate text-muted-foreground">{day(t.time)} · {t.name || "sale"} · {short(t.seller)} → {short(t.buyer)}</span>
                <span className="shrink-0 text-primary">{formatAmount(t.price, t.symbol)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
