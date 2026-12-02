import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";

const Museum = lazy(() => import("@/game/infinity/Museum"));
const WALLET = /^(0x[a-fA-F0-9]{40}|[\w.-]{2,64})$/;

export const Route = createFileRoute("/gallery")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { wallet?: string } => {
    const w = typeof s["wallet"] === "string" ? s["wallet"] : "";
    return WALLET.test(w) ? { wallet: w } : {};
  },
  head: () => ({ meta: [{ title: "Infinity NFT Gallery — XNOVA" }, { name: "description", content: "Walk an endless 3D gallery of every NFT a wallet owns across Ethereum, Polygon and Base." }] }),
  component: GalleryPage,
});

function GalleryPage() {
  const { wallet } = Route.useSearch();
  const [input, setInput] = useState(wallet ?? "");
  const [msg, setMsg] = useState("");
  const go = (w: string) => { window.location.href = w ? `/gallery?wallet=${encodeURIComponent(w)}` : "/gallery"; };
  const connect = async () => {
    const eth = (window as unknown as { ethereum?: { request: (a: { method: string }) => Promise<string[]> } }).ethereum;
    if (!eth) { setMsg("No browser wallet found — paste your address or install MetaMask / Coinbase Wallet."); return; }
    try { const [a] = await eth.request({ method: "eth_requestAccounts" }); if (a) go(a); } catch { setMsg("Wallet connection was cancelled."); }
  };
  return (
    <div className="theme-atelier">
      <Suspense fallback={<div className="grid min-h-screen place-items-center bg-black tracking-[0.4em] text-amber-200">INFINITY</div>}>
        <Museum key={wallet ?? "owner"} {...(wallet ? { owner: wallet } : {})} />
      </Suspense>
      <div className="fixed left-1/2 top-3 z-50 flex w-[min(96vw,560px)] -translate-x-1/2 flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-black/70 p-2 text-xs text-white backdrop-blur-md">
        <Link to="/" className="rounded-full bg-white/10 px-3 py-1.5">← City</Link>
        <input aria-label="Wallet address" value={input} onChange={(e) => setInput(e.target.value.trim())} placeholder="0x… wallet or OpenSea name" className="min-w-0 flex-1 rounded-full bg-white/10 px-3 py-1.5 outline-hidden" />
        <button onClick={() => WALLET.test(input) ? go(input) : setMsg("Enter a 0x address or OpenSea username.")} className="rounded-full bg-amber-300 px-3 py-1.5 font-semibold text-black">Load</button>
        <button onClick={connect} className="rounded-full bg-white/15 px-3 py-1.5">Connect wallet</button>
        {wallet && <button onClick={() => go("")} className="rounded-full bg-white/10 px-3 py-1.5">ANOMALYXIS gallery</button>}
        {msg && <p className="w-full px-2 text-amber-200">{msg}</p>}
      </div>
    </div>
  );
}
