export type Nft = { name: string; image: string; model: string; url: string; chain: string; contract: string; token: string };
/** Only actual glTF files are 3D media; images, video and HTML are not models. */
export function modelUrl(value: unknown): string {
  const url = mediaUrl(value);
  try { return /\.(glb|gltf)$/i.test(new URL(url).pathname) ? url : ""; } catch { return ""; }
}
export function nftLocation(value: string): { chain: string; contract: string; token: string } | null {
  try {
    const u = new URL(value);
    if (!["opensea.io", "www.opensea.io"].includes(u.hostname)) return null;
    const parts = u.pathname.split("/").filter(Boolean);
    const [kind, chain, contract, token] = parts;
    if ((kind !== "item" && kind !== "assets") || !chain || !contract || !token || !["ethereum", "polygon", "base", "arbitrum", "optimism", "avalanche", "bsc", "solana"].includes(chain) || !/^[a-zA-Z0-9]{20,100}$/.test(contract) || !/^[a-zA-Z0-9]{1,100}$/.test(token)) return null;
    return { chain, contract, token };
  } catch { return null; }
}
export function mediaUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const v = value.startsWith("ipfs://") ? `https://ipfs.io/ipfs/${value.slice(7).replace(/^ipfs\//, "")}` : value;
  try { return new URL(v).protocol === "https:" ? v : ""; } catch { return ""; }
}