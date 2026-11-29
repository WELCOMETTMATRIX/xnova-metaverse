import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useRef, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, Images, LineChart, RotateCcw, X } from "lucide-react";
import { fetchArtwork, openseaUrl, polygonscanUrl, TOTAL_ARTWORKS, WING_COUNT, wingIds, type Artwork } from "@/game/museum/collection";
import { fetchCandles, fetchMarket, formatUsd } from "@/game/museum/market";
import { MarketPanel } from "@/game/museum/MarketPanel";
import { CollectionPanel } from "@/game/museum/CollectionPanel";
import type { MoveInput } from "@/game/museum/Scene";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const MuseumScene = lazy(() => import("@/game/museum/Scene"));
export const Route = createFileRoute("/museum")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Memexcorp Museum | XNOVA City" },
    { name: "description", content: "Walk the Memexcorp NFT museum inside XNOVA City: original artworks across museum wings and the live XNOVA market." },
    { property: "og:title", content: "Memexcorp Museum | XNOVA City" },
    { property: "og:description", content: "Walk the Memexcorp NFT museum inside XNOVA City." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Museum,
});
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

function Museum() {
  const [wing, setWing] = useState(0);
  const [panel, setPanel] = useState<"gallery" | "market" | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const touchMove = useRef<MoveInput>({ forward: 0, strafe: 0 });
  const market = useQuery({ queryKey: ["museum-market"], queryFn: fetchMarket, refetchInterval: 60_000 });
  const pool = market.data?.pool;
  const candles = useQuery({ queryKey: ["museum-candles", pool], queryFn: () => pool ? fetchCandles(pool) : Promise.resolve([]), enabled: Boolean(pool), refetchInterval: 300_000 });
  const ids = wingIds(wing);
  const arts = useQueries({ queries: ids.map((id) => ({ queryKey: ["museum-art", id], queryFn: () => fetchArtwork(id), staleTime: Infinity, retry: 2 })) });
  const artworks = arts.map((q) => q.data);
  const sel: Artwork | undefined = selected !== null ? arts[ids.indexOf(selected)]?.data : undefined;
  const wingLabel = `Wing ${ROMAN[wing] ?? wing + 1}`;
  const changeWing = (d: number) => { setSelected(null); setWing((w) => (w + d + WING_COUNT) % WING_COUNT); setResetKey((k) => k + 1); };
  return <main className="fixed inset-0 overflow-hidden bg-background">
    <Suspense fallback={<div className="flex h-full items-center justify-center text-muted-foreground">Opening the museum…</div>}>
      <MuseumScene artworks={artworks} slots={ids} wingLabel={wingLabel} market={market.data} candles={candles.data ?? []} onSelect={setSelected} onOpenMarket={() => setPanel("market")} touchMove={touchMove} resetKey={resetKey} />
    </Suspense>
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-3 p-4">
      <Link to="/" className="glass pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold"><ArrowLeft className="size-4" /> City</Link>
      <div className="glass pointer-events-auto flex items-center gap-1 rounded-full px-1">
        <Button size="icon" variant="ghost" onClick={() => changeWing(-1)} aria-label="Previous wing"><ChevronLeft /></Button>
        <span className="min-w-28 text-center text-xs font-semibold">MEMEXCORP · {wingLabel} <span className="text-muted-foreground">/ {WING_COUNT}</span></span>
        <Button size="icon" variant="ghost" onClick={() => changeWing(1)} aria-label="Next wing"><ChevronRight /></Button>
      </div>
      <div className="pointer-events-auto flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => setPanel(panel === "gallery" ? null : "gallery")}><Images /> Art</Button>
        <Button variant="secondary" size="sm" onClick={() => setPanel(panel === "market" ? null : "market")}><LineChart /> {market.data ? formatUsd(market.data.priceUsd) : "Market"}</Button>
      </div>
    </header>
    <p className="glass pointer-events-none absolute bottom-4 left-1/2 z-10 -translate-x-1/2 rounded-full px-4 py-2 text-xs text-muted-foreground">WASD to walk · drag to look · click a painting · {TOTAL_ARTWORKS} original works</p>
    {panel && <aside aria-label="Museum panel" className="absolute bottom-16 right-3 top-20 z-20 flex w-[min(420px,calc(100%-1.5rem))] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
      <div className="flex items-center justify-between border-b border-border px-3 py-2"><span className="text-sm font-semibold">{panel === "market" ? "XNOVA market" : "Collection"}</span><Button size="icon" variant="ghost" onClick={() => setPanel(null)} aria-label="Close panel"><X /></Button></div>
      {panel === "market" ? <MarketPanel market={market.data} error={market.isError} /> : <CollectionPanel slots={ids} artworks={artworks} wingLabel={wingLabel} onSelect={setSelected} onRetry={() => { arts.forEach((a) => { if (!a.data) void a.refetch(); }); }} />}
    </aside>}
    <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        {selected !== null && <div className="grid gap-5 md:grid-cols-[1.3fr_1fr]">
          <div className="flex items-center justify-center rounded-md bg-background p-2">{sel?.image ? <img src={sel.image} alt={sel.name} className="max-h-[55vh] w-full object-contain" /> : <Button variant="ghost" onClick={() => { void arts[ids.indexOf(selected)]?.refetch(); }}><RotateCcw /> Load artwork</Button>}</div>
          <div className="flex flex-col gap-3"><p className="text-xs font-semibold text-primary">MEMEXCORP / ORIGINAL ART</p><DialogTitle className="break-words text-2xl font-semibold">{sel?.name ?? `MEMEXCORP #${selected}`}</DialogTitle><p className="text-xs text-muted-foreground">Token #{selected} · Polygon</p><DialogDescription className="max-h-48 overflow-y-auto text-sm">{sel?.description || "An original work from the MEMEXCORP collection."}</DialogDescription><div className="mt-auto flex flex-col gap-2"><Button asChild><a href={openseaUrl(selected)} target="_blank" rel="noreferrer">View on OpenSea <ExternalLink /></a></Button><Button asChild variant="secondary"><a href={polygonscanUrl(selected)} target="_blank" rel="noreferrer">View on Polygonscan <ExternalLink /></a></Button></div></div>
        </div>}
      </DialogContent>
    </Dialog>
  </main>;
}
