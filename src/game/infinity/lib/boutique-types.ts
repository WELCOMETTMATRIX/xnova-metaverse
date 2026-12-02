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
export const DEMO_PRODUCTS: Product[] = [
  { id: "d-obsidian-trench", name: "Obsidian Leather Trench", price: 2890, currency: "USD", description: "Full-length lambskin trench with a lacquered finish and sculpted storm collar.", sizes: S, collection: "atrium", kind: "coat", color: "#0b0b0d", source: "demo" },
  { id: "d-ivory-suit", name: "Ivory Column Suit", price: 2450, currency: "USD", description: "Double-faced wool coat over a cropped bustier and wide-leg trouser.", sizes: S, collection: "atrium", kind: "coat", color: "#efe9dd", source: "demo" },
  { id: "d-m-noir-coat", name: "Noir Overcoat", price: 1980, currency: "USD", description: "Cashmere-wool overcoat, dropped shoulder, hidden placket.", sizes: S, collection: "men", kind: "coat", color: "#121214", source: "demo" },
  { id: "d-m-graphite", name: "Graphite Field Jacket", price: 1290, currency: "USD", description: "Technical gabardine with gold-tone hardware.", sizes: S, collection: "men", kind: "jacket", color: "#3a3a40", source: "demo" },
  { id: "d-m-poplin", name: "Atelier Poplin Shirt", price: 520, currency: "USD", description: "Crisp Italian cotton poplin with mother-of-pearl buttons.", sizes: S, collection: "men", kind: "shirt", color: "#f4f1ea", source: "demo" },
  { id: "d-m-onyx-shirt", name: "Onyx Silk Shirt", price: 690, currency: "USD", description: "Heavy silk crepe, relaxed fit.", sizes: S, collection: "men", kind: "shirt", color: "#1a1a1e", source: "demo" },
  { id: "d-m-tee", name: "Monogram Tee", price: 340, currency: "USD", description: "Mercerised cotton jersey, tonal A monogram.", sizes: S, collection: "men", kind: "tee", color: "#26262b", source: "demo" },
  { id: "d-m-trouser", name: "Pleated Wool Trouser", price: 780, currency: "USD", description: "High-rise pleated trouser in tropical wool.", sizes: ["28", "30", "32", "34", "36"], collection: "men", kind: "pants", color: "#1c1c20", source: "demo" },
  { id: "d-w-gown", name: "Eclipse Slip Gown", price: 2150, currency: "USD", description: "Bias-cut satin gown with a liquid drape.", sizes: S, collection: "women", kind: "dress", color: "#0d0d0f", source: "demo" },
  { id: "d-w-champagne", name: "Champagne Silk Dress", price: 1680, currency: "USD", description: "Fluid silk charmeuse midi with a cowl neck.", sizes: S, collection: "women", kind: "dress", color: "#c9b48a", source: "demo" },
  { id: "d-w-cream-coat", name: "Cream Wrap Coat", price: 2290, currency: "USD", description: "Belted double-face cashmere wrap coat.", sizes: S, collection: "women", kind: "coat", color: "#ece6da", source: "demo" },
  { id: "d-w-blazer", name: "Sculpted Blazer", price: 1450, currency: "USD", description: "Strong-shoulder blazer with a cinched waist.", sizes: S, collection: "women", kind: "jacket", color: "#151517", source: "demo" },
  { id: "d-w-blouse", name: "Pearl Organza Blouse", price: 640, currency: "USD", description: "Sheer organza with a pussy-bow neck.", sizes: S, collection: "women", kind: "shirt", color: "#f4f1ea", source: "demo" },
  { id: "d-w-trouser", name: "Wide-Leg Trouser", price: 820, currency: "USD", description: "Floor-grazing wide-leg trouser in crepe.", sizes: S, collection: "women", kind: "pants", color: "#ece6da", source: "demo" },
  { id: "d-a-tote", name: "Monolith Tote", price: 1890, currency: "USD", description: "Structured calfskin tote with gold A clasp.", sizes: ["One size"], collection: "accessories", kind: "bag", color: "#0b0b0d", source: "demo" },
  { id: "d-a-mini", name: "Ivory Mini Bag", price: 1250, currency: "USD", description: "Top-handle mini in smooth ivory leather.", sizes: ["One size"], collection: "accessories", kind: "bag", color: "#efe9dd", source: "demo" },
  { id: "d-a-gold", name: "Aurum Clutch", price: 980, currency: "USD", description: "Brushed gold-leaf leather evening clutch.", sizes: ["One size"], collection: "accessories", kind: "bag", color: "#c9b48a", source: "demo" },
  { id: "d-a-weekender", name: "Night Weekender", price: 2350, currency: "USD", description: "Soft grained leather weekender.", sizes: ["One size"], collection: "accessories", kind: "bag", color: "#1c1c20", source: "demo" },
];
