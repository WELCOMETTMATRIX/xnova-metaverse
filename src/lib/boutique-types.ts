export type Collection = "atrium" | "men" | "women" | "accessories";
export type GarmentKind = "coat" | "jacket" | "shirt" | "tee" | "dress" | "pants" | "bag";

export interface Product {
  id: string;
  name: string;
  price: number;
  currency: string;
  description: string;
  sizes: string[];
  collection: Collection;
  kind: GarmentKind;
  color: string;
  image?: string;
  source: "demo" | "printify";
}

export interface CartItem {
  productId: string;
  size: string;
  qty: number;
}

export function cartTotal(cart: CartItem[], products: Product[]): number {
  let total = 0;
  for (const item of cart) {
    const p = products.find((x) => x.id === item.productId);
    if (p) total += p.price * item.qty;
  }
  return Math.round(total * 100) / 100;
}

export function cartCount(cart: CartItem[]): number {
  return cart.reduce((n, i) => n + i.qty, 0);
}

const PALETTE = ["#0d0d0f", "#ece6da", "#1c1c20", "#3a3a40", "#c9b48a", "#f4f1ea", "#26262b"];

export function colorFor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length] ?? "#0d0d0f";
}

export function classify(title: string, tags: string[]): { collection: Collection; kind: GarmentKind } {
  const t = `${title} ${tags.join(" ")}`.toLowerCase();
  let kind: GarmentKind = "tee";
  if (/bag|tote|backpack|purse|mug|hat|cap|case|accessor|sock|poster/.test(t)) kind = "bag";
  else if (/coat|trench|parka/.test(t)) kind = "coat";
  else if (/jacket|bomber|hoodie|sweatshirt|zip/.test(t)) kind = "jacket";
  else if (/dress|skirt/.test(t)) kind = "dress";
  else if (/pant|jogger|trouser|legging|short/.test(t)) kind = "pants";
  else if (/shirt|blouse|polo|button/.test(t) && !/t-shirt|tee/.test(t)) kind = "shirt";
  let collection: Collection;
  if (kind === "bag") collection = "accessories";
  else if (/women|womens|woman|female|ladies|dress/.test(t)) collection = "women";
  else if (/\bmen\b|mens|\bman\b|male/.test(t)) collection = "men";
  else collection = colorFor(title).charCodeAt(2) % 2 === 0 ? "men" : "women";
  return { collection, kind };
}

const S = ["XS", "S", "M", "L", "XL"];
/** Shape of a live catalog product (see product-types.ts), kept minimal so this file stays dependency-free. */
export interface CatalogLike {
  id: string; title: string; description: string; minPrice: number; tags: string[];
  images: { src: string }[]; options: { name: string; values: { title: string }[] }[];
}

/** Turn the live store catalog into boutique floor pieces: first four garments headline the atrium runway. */
export function fromCatalog(list: CatalogLike[]): Product[] {
  let runway = 0;
  return list.map((p) => {
    const { collection, kind } = classify(p.title, p.tags);
    const sizeOpt = p.options.find((o) => /size/i.test(o.name));
    const featured = kind !== "bag" && runway < 4;
    if (featured) runway++;
    return {
      id: p.id, name: p.title, price: Math.round(p.minPrice) / 100, currency: "USD",
      description: p.description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 400),
      sizes: sizeOpt?.values.map((v) => v.title) ?? ["One size"],
      collection: featured ? "atrium" : collection, kind, color: colorFor(p.title),
      ...(p.images[0] ? { image: p.images[0].src } : {}),
      source: "printify" as const,
    };
  });
}
