import { useEffect, useMemo, useState } from "react";
import { ExternalLink, LayoutGrid, Loader2, Move, Search, X } from "lucide-react";
import { findNft, useHalls, useMuseum, type RoomId } from "./lib/museum-store";
import { CHAINS, CHAIN_LABEL, HALLS, HALL_LABEL, creatorLabel, formatAmount, hallOf, type HallId } from "./lib/nft-types";
import { ROOMS, camBus, input } from "./world";
import { framePose } from "./Gallery";
import { Trades } from "./Trades";
import { DEFAULT_LOOK } from "./lib/museum-store";

const TINTS = ["#ffffff", "#ffb3c7", "#a8d8ff", "#b8f0c0", "#ffe08a", "#c9b3ff"];
const GLOWS = ["#ffffff", "#ff5fa2", "#3fb6ff", "#4ee07a", "#ffb020", "#9b6bff"];
const LOOK_KEY = "infinity-look";

function Customizer() {
  const look = useMuseum((s) => s.look);
  const setLook = useMuseum((s) => s.setLook);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOOK_KEY);
      if (saved) setLook(JSON.parse(saved));
    } catch { /* ignore bad saved look */ }
  }, [setLook]);
  useEffect(() => localStorage.setItem(LOOK_KEY, JSON.stringify(look)), [look]);
  const swatches = (label: string, list: string[], key: "color" | "accent") => (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">{label}</span>
      <div className="flex gap-1.5">
        {list.map((c, i) => (
          <button key={c} aria-label={`${label} ${i === 0 ? "none" : c}`} aria-pressed={look[key] === c} onClick={() => setLook({ [key]: c })}
            className={`h-6 w-6 rounded-full border-2 ${look[key] === c ? "border-primary" : "border-transparent"}`} style={{ background: c }} />
        ))}
      </div>
    </div>
  );
  const slider = (label: string, key: "size" | "speed", min: number, max: number) => (
    <label className="flex items-center justify-between gap-3">
      <span className="w-24 shrink-0 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">{label}</span>
      <input type="range" min={min} max={max} step={0.05} value={look[key]} onChange={(e) => setLook({ [key]: Number(e.target.value) })} className="w-36 accent-primary" />
      <span className="w-10 text-right text-xs text-primary">{look[key].toFixed(2)}×</span>
    </label>
  );
  return (
    <div className={`mx-auto mt-8 max-w-sm space-y-3 rounded-sm p-4 text-left ${glass}`} aria-label="Customize your character">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xs tracking-[0.3em] text-primary">YOUR CHARACTER</h2>
        <button onClick={() => setLook(DEFAULT_LOOK)} className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground">Reset</button>
      </div>
      {swatches("Color", TINTS, "color")}
      {swatches("Glow", GLOWS, "accent")}
      {slider("Size", "size", 0.7, 1.4)}
      {slider("Walk speed", "speed", 0.5, 2.5)}
    </div>
  );
}

const glass = "border border-primary/25 bg-background/75 backdrop-blur-xl";
const goldBtn = "rounded-sm bg-primary px-5 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-primary-foreground transition hover:brightness-110 disabled:opacity-40";
const ghostBtn = "rounded-sm border border-primary/40 px-3 py-2 text-[11px] uppercase tracking-[0.2em] text-foreground transition hover:bg-primary/10";

function thumb(url: string | null) {
  if (!url) return undefined;
  return url.includes("seadn.io") && !url.includes("?") ? `${url}?w=240` : url;
}

function Catalogue({ onClose }: { onClose: () => void }) {
  const halls = useHalls();
  const creators = useMuseum((s) => s.infos);
  const [chain, setChain] = useState<HallId | "all">("all");
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const all = chain === "all" ? HALLS.flatMap((h) => halls[h]) : halls[chain];
    const s = q.trim().toLowerCase();
    if (!s) return all;
    return all.filter((n) => `${n.name} ${n.collection} ${creatorLabel(creators[n.collKey])}`.toLowerCase().includes(s));
  }, [halls, chain, q, creators]);
  return (
    <div className={`pointer-events-auto absolute inset-y-0 right-0 flex w-full max-w-md flex-col ${glass}`} role="dialog" aria-label="Collection catalogue">
      <div className="flex items-center justify-between border-b border-primary/20 px-5 py-4">
        <h2 className="font-display text-lg tracking-[0.25em] text-primary">CATALOGUE</h2>
        <button onClick={onClose} aria-label="Close catalogue" className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
      </div>
      <div className="space-y-3 border-b border-primary/20 px-5 py-4">
        <label className="flex items-center gap-2 rounded-sm border border-primary/25 px-3 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search works, collections, creators" className="w-full bg-transparent text-sm outline-hidden placeholder:text-muted-foreground" />
        </label>
        <div className="flex flex-wrap gap-1">
          {(["all", ...HALLS] as const).map((c) => (
            <button key={c} onClick={() => setChain(c)} className={`rounded-sm px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] ${chain === c ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {c === "all" ? "All" : HALL_LABEL[c]} {c !== "all" && `(${halls[c].length})`}
            </button>
          ))}
        </div>
      </div>
      <ul className="grid flex-1 grid-cols-2 content-start gap-3 overflow-y-auto p-5">
        {list.slice(0, 300).map((n) => (
          <li key={n.key}>
            <button onClick={() => { onClose(); const h = hallOf(n, creators[n.collKey]); const i = halls[h].findIndex((x) => x.key === n.key); const f = framePose(h, i); camBus.focusAt(f.pos, f.normal, n.key); }} className="group w-full text-left">
              <div className="aspect-square overflow-hidden rounded-sm border border-primary/20 bg-muted">
                {n.image && <img src={thumb(n.image)} alt={n.name} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />}
              </div>
              <div className="mt-1.5 truncate text-xs text-foreground">{n.name}</div>
              <div className="truncate text-[10px] text-primary/80">by {creatorLabel(creators[n.collKey])}</div>
              <div className="truncate text-[10px] text-muted-foreground">Floor {creators[n.collKey] ? formatAmount(creators[n.collKey]!.floor, creators[n.collKey]!.floorSymbol) : "…"}</div>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="col-span-2 text-sm text-muted-foreground">No works match.</li>}
      </ul>
    </div>
  );
}

function HoldButton({ label, axis, v }: { label: string; axis: "forward" | "right"; v: number }) {
  const set = (on: boolean) => (input[axis] = on ? v : 0);
  return (
    <button aria-label={label} onPointerDown={() => set(true)} onPointerUp={() => set(false)} onPointerLeave={() => set(false)} className={`h-12 w-12 rounded-full ${glass} text-primary`}>
      {label === "Forward" ? "▲" : label === "Back" ? "▼" : label === "Left" ? "◀" : "▶"}
    </button>
  );
}

export function Hud() {
  const entered = useMuseum((s) => s.entered);
  const room = useMuseum((s) => s.room);
  const nfts = useMuseum((s) => s.nfts);
  const loading = useMuseum((s) => s.loading);
  const creators = useMuseum((s) => s.infos);
  const halls = useHalls();
  const error = useMuseum((s) => s.error);
  const selected = useMuseum((s) => findNft(s.nfts, s.selectedId));
  const hovered = useMuseum((s) => findNft(s.nfts, s.hovered));
  const [cat, setCat] = useState(false);
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(window.matchMedia("(pointer: coarse)").matches), []);
  const total = CHAINS.reduce((a, c) => a + nfts[c].length, 0);
  const busy = CHAINS.some((c) => loading[c]);
  const count = (r: RoomId) => (r === "atrium" ? total : halls[r].length);
  const selCreator = selected ? creators[selected.collKey] : undefined;

  return (
    <div className="pointer-events-none absolute inset-0 font-sans text-foreground">
      <div className="pointer-events-auto absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-linear-to-b from-background/85 to-transparent px-4 py-3 md:px-8">
        <div className="min-w-0 leading-none">
          <div className="font-display text-lg tracking-[0.3em] text-primary md:text-xl">INFINITY</div>
          <div className="mt-1 truncate text-[9px] uppercase tracking-[0.45em] text-muted-foreground">Metaverse · WELCOMETTMATRIX · d5jnk.c.wam</div>
        </div>
        {entered && (
          <nav className="hidden gap-1 md:flex" aria-label="Galleries">
            {(Object.keys(ROOMS) as RoomId[]).map((r) => (
              <button key={r} onClick={() => camBus.flyTo(r)} className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.25em] transition ${room === r ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                {ROOMS[r].label} <span className="text-[9px] opacity-60">{count(r)}</span>
              </button>
            ))}
          </nav>
        )}
        <button onClick={() => setCat(true)} className={`${ghostBtn} shrink-0`} aria-label="Open catalogue">
          <LayoutGrid className="mr-1 inline h-3.5 w-3.5" />
          <span className="hidden sm:inline">Catalogue</span>
        </button>
      </div>

      {entered && (
        <nav className="pointer-events-auto absolute inset-x-0 top-16 flex justify-center gap-1 md:hidden" aria-label="Galleries mobile">
          {(Object.keys(ROOMS) as RoomId[]).map((r) => (
            <button key={r} onClick={() => camBus.flyTo(r)} className={`rounded-sm px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] ${room === r ? "bg-primary text-primary-foreground" : "bg-background/60 text-muted-foreground"}`}>
              {ROOMS[r].label}
            </button>
          ))}
        </nav>
      )}

      {!entered && (
        <div className="absolute inset-0 grid place-items-center bg-background/40 px-6">
          <div className="pointer-events-auto max-w-xl text-center">
            <p className="text-[10px] uppercase tracking-[0.6em] text-muted-foreground">A private museum of digital art</p>
            <h1 className="mt-4 font-display text-5xl tracking-[0.2em] text-primary md:text-7xl">INFINITY</h1>
            <p className="mt-2 font-display text-sm tracking-[0.5em] text-foreground/80">METAVERSE</p>
            <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-muted-foreground">
              Every work collected by WELCOMETTMATRIX on Ethereum, Polygon, Base and WAX (d5jnk.c.wam), credited to its creator with live floor prices, plus a separate hall for the works they created.
            </p>
            <Customizer />
            <div className="mt-6 flex items-center justify-center gap-3">
              <button onClick={() => camBus.enter()} className={goldBtn}>Enter the museum</button>
            </div>
            <p className="mt-5 flex items-center justify-center gap-2 text-[11px] uppercase tracking-[0.25em] text-muted-foreground" aria-live="polite">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {busy ? `Curating · ${total} works found` : `${total} works on display`}
            </p>
          </div>
        </div>
      )}

      {entered && !selected && (
        <>
          <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/80" />
          {hovered && (
            <div className={`absolute left-1/2 top-[56%] -translate-x-1/2 rounded-sm px-4 py-2 text-center ${glass}`}>
              <div className="text-xs">{hovered.name}</div>
              <div className="text-[10px] text-primary">by {creatorLabel(creators[hovered.collKey])} · floor {creators[hovered.collKey] ? formatAmount(creators[hovered.collKey]!.floor, creators[hovered.collKey]!.floorSymbol) : "…"} · click to view</div>
            </div>
          )}
          <div className="absolute bottom-4 left-4 hidden items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-muted-foreground md:flex">
            <Move className="h-3.5 w-3.5" /> WASD to walk · mouse to look · click a work · Esc to step back
          </div>
          <div className="absolute bottom-4 right-4 text-[10px] uppercase tracking-[0.25em] text-muted-foreground" aria-live="polite">
            {busy ? "Hanging new works…" : `${total} works`}
          </div>
          {touch && (
            <div className="pointer-events-auto absolute bottom-6 left-6 grid grid-cols-3 gap-1">
              <span /><HoldButton label="Forward" axis="forward" v={1} /><span />
              <HoldButton label="Left" axis="right" v={-1} /><HoldButton label="Back" axis="forward" v={-1} /><HoldButton label="Right" axis="right" v={1} />
            </div>
          )}
        </>
      )}

      {error && total === 0 && !busy && (
        <div className={`pointer-events-auto absolute bottom-16 left-1/2 -translate-x-1/2 rounded-sm px-4 py-2 text-xs ${glass}`}>{error}</div>
      )}

      {selected && (
        <aside className={`pointer-events-auto absolute right-4 top-20 flex max-h-[calc(100%-6rem)] w-[min(380px,calc(100%-2rem))] flex-col overflow-y-auto rounded-sm p-6 ${glass}`} aria-label="Artwork details">
          <button onClick={() => useMuseum.getState().select(null)} aria-label="Close details" className="absolute right-4 top-4 text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
          <p className="text-[10px] uppercase tracking-[0.4em] text-primary">{CHAIN_LABEL[selected.chain]}{selCreator?.mine ? " · My creation" : ""}</p>
          <h2 className="mt-2 pr-6 font-display text-2xl leading-tight">{selected.name}</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div>
              <dt className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Creator</dt>
              <dd className="mt-0.5 text-primary">
                {selCreator?.address ? (
                  <a href={selected.chain === "wax" ? `https://atomichub.io/profile/wax-mainnet/${selCreator.address}` : `https://opensea.io/${selCreator.username ?? selCreator.address}`} target="_blank" rel="noreferrer" className="hover:underline">{creatorLabel(selCreator)}</a>
                ) : creatorLabel(selCreator)}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Collection</dt>
              <dd className="mt-0.5">{selCreator?.collectionName ?? selected.collection}</dd>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Floor price</dt>
                <dd className="mt-0.5 text-primary">{selCreator ? formatAmount(selCreator.floor, selCreator.floorSymbol) : "…"}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Collection volume</dt>
                <dd className="mt-0.5">{selCreator ? formatAmount(selCreator.volume, selCreator.volumeSymbol) : "…"}</dd>
              </div>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Token</dt>
              <dd className="mt-0.5 break-all font-mono text-xs text-muted-foreground">#{selected.identifier}</dd>
            </div>
          </dl>
          <Trades nft={selected} />
          {selected.description && <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{selected.description}</p>}
          <a href={selected.url} target="_blank" rel="noreferrer" className={`${goldBtn} mt-6 inline-flex items-center justify-center gap-2`}>
            {selected.chain === "wax" ? "View on AtomicHub" : "View on OpenSea"} <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </aside>
      )}

      {cat && <Catalogue onClose={() => setCat(false)} />}
    </div>
  );
}
