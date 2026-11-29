/** Public product data shown in the plaza store; never includes Printify credentials. */
export type StoreProduct = { id: string; title: string; image: string; price: string; url: string };
export const STORE_URL = "https://memexcorp.printify.me/";
type RawVariant = { price?: number; is_enabled?: boolean; is_default?: boolean };
type RawImage = { src?: string; is_default?: boolean };
export type RawProduct = { id?: string; title?: string; visible?: boolean; images?: RawImage[]; variants?: RawVariant[]; external?: { handle?: string } };

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
/** Visible products with a photo only; links stay on the Memexcorp storefront. */
export function toStoreProduct(p: RawProduct): StoreProduct | null {
  if (!p.id || p.visible === false) return null;
  const image = (p.images?.find((i) => i.is_default) ?? p.images?.[0])?.src ?? "";
  if (!image.startsWith("https://")) return null;
  const enabled = (p.variants ?? []).filter((v) => v.is_enabled !== false && typeof v.price === "number");
  const v = enabled.find((x) => x.is_default) ?? enabled[0];
  const handle = p.external?.handle ?? "";
  const url = handle.startsWith(STORE_URL) ? handle : STORE_URL;
  return { id: p.id, title: (p.title ?? "Memexcorp product").slice(0, 80), image, price: v?.price !== undefined ? formatCents(v.price) : "", url };
}
