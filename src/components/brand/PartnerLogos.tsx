import { siOpensea, siEthereum, siSolana, siPolygon, siThreedotjs, siWebrtc } from "simple-icons";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";

type Partner = { name: string; role: string; href: string; mark: React.ReactNode; color: string };

function Si({ path, title }: { path: string; title: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current"><title>{title}</title><path d={path} /></svg>;
}

/** Printify has no public icon set; a neutral wordmark badge in its brand green. */
function PrintifyMark() {
  return <span aria-hidden className="grid size-5 place-items-center rounded-[5px] bg-[#39b75d] text-[11px] font-black leading-none text-white">P</span>;
}

export const PARTNERS: Partner[] = [
  { name: "OpenSea", role: "NFT gallery & market", href: "https://opensea.io", mark: <Si path={siOpensea.path} title="OpenSea" />, color: "#2081E2" },
  { name: "Printify", role: "Store & merch", href: "https://printify.com", mark: <PrintifyMark />, color: "#39B75D" },
  { name: "Lovable", role: "Sign-in & cloud", href: "https://lovable.dev", mark: <LovableMark className="size-5" />, color: "#FF6B6B" },
  { name: "Ethereum", role: "NFT chain", href: "https://ethereum.org", mark: <Si path={siEthereum.path} title="Ethereum" />, color: "#8C8CFF" },
  { name: "Solana", role: "Token apps", href: "https://solana.com", mark: <Si path={siSolana.path} title="Solana" />, color: "#9945FF" },
  { name: "Polygon", role: "NFT chain", href: "https://polygon.technology", mark: <Si path={siPolygon.path} title="Polygon" />, color: "#7B3FE4" },
  { name: "Three.js", role: "3D engine", href: "https://threejs.org", mark: <Si path={siThreedotjs.path} title="Three.js" />, color: "#FFFFFF" },
  { name: "WebRTC", role: "Voice & video calls", href: "https://webrtc.org", mark: <Si path={siWebrtc.path} title="WebRTC" />, color: "#FFFFFF" },
];

/** "Powered by" strip of the services XNOVA integrates with. */
export function PartnerLogos({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  if (compact) {
    return (
      <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`} aria-label="Powered by">
        {PARTNERS.slice(0, 3).map((p) => (
          <a key={p.name} href={p.href} target="_blank" rel="noopener noreferrer" title={`${p.name} — ${p.role}`} className="glass pointer-events-auto flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ color: p.color }}>
            {p.mark}<span className="text-foreground">{p.name}</span>
          </a>
        ))}
      </div>
    );
  }
  return (
    <div className={`grid grid-cols-2 gap-2 ${className}`}>
      {PARTNERS.map((p) => (
        <a key={p.name} href={p.href} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-2 rounded-xl bg-white/5 p-2.5 transition hover:bg-white/10">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-black/40" style={{ color: p.color }}>{p.mark}</span>
          <span className="min-w-0"><span className="block truncate text-xs font-semibold">{p.name}</span><span className="block truncate text-[10px] text-muted-foreground">{p.role}</span></span>
        </a>
      ))}
    </div>
  );
}
