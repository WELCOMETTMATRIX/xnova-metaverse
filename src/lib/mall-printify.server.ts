import type { CatalogResult, Product } from "./product-types";

const STORE_URL = "https://memexcorp.printify.me";
const API = "https://api.printify.com/v1";

type RawProduct = {
  id: string; title: string; description?: string; tags?: string[]; visible?: boolean; is_deleted?: boolean;
  external?: { handle?: string } | null;
  options?: { name: string; type: string; values: { id: number; title: string }[] }[];
  variants?: { id: number; title: string; price: number; is_enabled: boolean; is_available: boolean; options: number[] }[];
  images?: { src: string; variant_ids: number[]; is_default?: boolean }[];
};

function stripHtml(s: string) {
  return s.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

function mapProduct(p: RawProduct): Product | null {
  if (!p.id || !p.title || p.visible === false || p.is_deleted) return null;
  const variants = (p.variants ?? []).filter((v) => v.is_enabled).map((v) => ({
    id: v.id, title: v.title, price: v.price, available: v.is_available, options: v.options,
  }));
  if (variants.length === 0) return null;
  const images = [...(p.images ?? [])]
    .sort((a, b) => Number(b.is_default ?? false) - Number(a.is_default ?? false))
    .slice(0, 12)
    .map((i) => ({ src: i.src, variantIds: i.variant_ids }));
  const used = new Set(variants.flatMap((v) => v.options));
  const options = (p.options ?? []).map((o) => ({ ...o, values: o.values.filter((v) => used.has(v.id)) }));
  return {
    id: p.id,
    title: p.title,
    description: stripHtml(p.description ?? "").slice(0, 2000),
    url: p.external?.handle?.startsWith("http") ? p.external.handle : `${STORE_URL}/product/${p.id}`,
    images, options, variants,
    minPrice: Math.min(...variants.map((v) => v.price)),
    tags: (p.tags ?? []).slice(0, 8),
  };
}

export async function fetchCatalog(token: string | undefined): Promise<CatalogResult> {
  if (!token) return { products: [], error: "Store connection is not configured." };
  const headers = { Authorization: `Bearer ${token}`, "User-Agent": "HoloMall" };
  try {
    const shopsRes = await fetch(`${API}/shops.json`, { headers });
    if (!shopsRes.ok) throw new Error(`shops ${shopsRes.status}`);
    const shops = (await shopsRes.json()) as { id: number; sales_channel: string }[];
    const shop = shops.find((s) => s.sales_channel === "storefront") ?? shops[0];
    if (!shop) return { products: [], error: "No store found." };
    const products: Product[] = [];
    for (let page = 1; page <= 4; page++) {
      const r = await fetch(`${API}/shops/${shop.id}/products.json?limit=50&page=${page}`, { headers });
      if (!r.ok) throw new Error(`products ${r.status}`);
      const body = (await r.json()) as { data?: RawProduct[]; last_page?: number };
      for (const raw of body.data ?? []) {
        const m = mapProduct(raw);
        if (m) products.push(m);
      }
      if (!body.last_page || page >= body.last_page) break;
    }
    return { products };
  } catch (e) {
    console.error("Printify fetch failed", e);
    return { products: [], error: "The store catalog is temporarily unavailable." };
  }
}
