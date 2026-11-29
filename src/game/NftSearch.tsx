import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, Lightformer } from "@react-three/drei";
import { Search, Plus, ExternalLink, Box, Eye, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { searchNfts } from "./nft.functions";
import { FEATURED_NFT_URLS } from "./nft-data";
import type { Nft } from "./nft";
import NftDisplay from "./NftDisplay";

export default function NftSearch({ onSelect }: { onSelect: (n: Nft) => void }) {
  const search = useServerFn(searchNfts);
  const [query, setQuery] = useState("memexcorp");
  const [results, setResults] = useState<Nft[]>([]);
  const [preview, setPreview] = useState<Nft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (value: string) => { setBusy(true); setError(""); setResults([]); setPreview(null); try { const items = await search({ data: { query: value } }); setResults(items); if (!items.length) setError("No NFTs found."); } catch (e) { setError(e instanceof Error ? e.message : "NFT lookup failed."); } finally { setBusy(false); } };
  return <div className="space-y-2"><h3 className="text-sm font-semibold">OpenSea · 3D NFTs</h3><form onSubmit={(e) => { e.preventDefault(); void run(query); }} className="flex gap-1"><input aria-label="Search NFTs" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Collection slug or NFT item link" className="min-w-0 flex-1 rounded-md bg-muted px-2 py-2 text-xs" /><Button size="icon" disabled={busy} aria-label="Find NFTs"><Search className="size-4" /></Button></form>
    <select aria-label="Featured NFT" defaultValue="" className="w-full rounded-md bg-muted p-2 text-xs" onChange={(e) => { if (e.target.value) { setQuery(e.target.value); void run(e.target.value); } }}><option value="">Memexcorp plaza NFTs…</option>{FEATURED_NFT_URLS.map((url, i) => <option key={url} value={url}>Featured NFT {i + 1}</option>)}</select>
    {busy && <p className="text-xs text-muted-foreground">Finding 3D files…</p>}{error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    {preview && <div className="relative aspect-square overflow-hidden rounded-md border border-border bg-background"><Button size="icon" variant="secondary" className="absolute right-1 top-1 z-10 size-7" aria-label="Close NFT preview" onClick={() => setPreview(null)}><X className="size-3" /></Button><Canvas camera={{ position: [0, 0.4, 4], fov: 42 }} dpr={1}><ambientLight intensity={1.5} /><directionalLight position={[3, 4, 5]} intensity={3} /><Environment resolution={64}><Lightformer intensity={2} position={[0, 4, 0]} scale={[6, 6, 1]} /></Environment><NftDisplay model={preview.model} title={preview.name} url={preview.url} w={2} h={2} d={2} preview /><OrbitControls enablePan={false} /></Canvas></div>}
    <div className="max-h-64 space-y-2 overflow-y-auto">{results.map((n) => <div key={n.url} className="rounded-md border border-border p-2"><div className="flex items-center gap-2"><Box className="size-5 shrink-0 text-accent" /><p className="min-w-0 text-xs font-semibold">{n.name}</p></div><p className={`mt-1 text-[10px] ${n.model ? "text-success" : "text-muted-foreground"}`}>{n.model ? "3D model available" : "No supported 3D file — image/video only"}</p><div className="mt-2 flex items-center gap-1"><Button size="sm" variant="secondary" disabled={!n.model} className="h-7 px-2 text-[10px]" onClick={() => onSelect(n)}><Plus className="size-3" />Place</Button><Button size="icon" variant="ghost" className="size-7" disabled={!n.model} aria-label={`Preview ${n.name} in 3D`} onClick={() => setPreview(n)}><Eye className="size-3" /></Button><Button asChild size="icon" variant="ghost" className="ml-auto size-7"><a href={n.url} target="_blank" rel="noreferrer" aria-label={`View ${n.name}`}><ExternalLink className="size-3" /></a></Button></div></div>)}</div>
  </div>;
}
