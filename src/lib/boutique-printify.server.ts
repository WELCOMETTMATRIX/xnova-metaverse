import { classify, colorFor, type Product } from "./boutique-types";

const BASE = "https://api.printify.com/v1";

async function pf<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}`, "User-Agent": "Anomalyxis-Boutique" },
  });
  if (!res.ok) {
    const body = await res.text();
    console.error(`Printify ${path} failed [${res.status}]: ${body.slice(0, 500)}`);
    if (res.status === 401 || res.status === 403) throw new Error("Printify rejected this API token. Check it has shops and products read access.");
    if (res.status === 404) throw new Error("Printify could not find that shop.");
    if (res.status === 429) throw new Error("Printify rate limit reached. Try again in a minute.");
    throw new Error(`Printify request failed (${res.status}).`);
  }
  return (await res.json()) as T;
}

interface PfShop { id: number; title: string; sales_channel: string }
interface PfProduct {
  id: string;
  title: string;
  description?: string;
  tags?: string[];
  images?: { src: string; is_default?: boolean }[];
  options?: { name: string; type: string; values: { id: number; title: string }[] }[];
  variants?: { id: number; price: number; is_enabled: boolean; options: number[] }[];
}

export async function listShops(token: string) {
  const shops = await pf<PfShop[]>("/shops.json", token);
  return shops.map((s) => ({ id: String(s.id), title: s.title, channel: s.sales_channel }));
}

export async function listProducts(token: string, shopId: string): Promise<Product[]> {
  const out: Product[] = [];
  for (let page = 1; page <= 4; page++) {
    const res = await pf<{ data: PfProduct[]; last_page: number }>(`/shops/${encodeURIComponent(shopId)}/products.json?limit=50&page=${page}`, token);
    for (const p of res.data) out.push(mapProduct(p));
    if (page >= res.last_page) break;
  }
  return out;
}

function mapProduct(p: PfProduct): Product {
  const tags = p.tags ?? [];
  const { collection, kind } = classify(p.title, tags);
  const enabled = (p.variants ?? []).filter((v) => v.is_enabled);
  const prices = enabled.map((v) => v.price).filter((n) => n > 0);
  const price = prices.length ? Math.min(...prices) / 100 : 0;
  const sizeOpt = (p.options ?? []).find((o) => o.type === "size" || /size/i.test(o.name));
  const usedIds = new Set(enabled.flatMap((v) => v.options));
  const sizes = sizeOpt ? sizeOpt.values.filter((v) => usedIds.has(v.id)).map((v) => v.title) : [];
  const img = (p.images ?? []).find((i) => i.is_default) ?? (p.images ?? [])[0];
  const description = (p.description ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 500);
  const product: Product = {
    id: `pf-${p.id}`,
    name: p.title.slice(0, 80),
    price,
    currency: "USD",
    description,
    sizes: sizes.length ? sizes : ["One size"],
    collection,
    kind,
    color: colorFor(p.title),
    source: "printify",
  };
  if (img) product.image = img.src;
  return product;
}
