import { createServerFn } from "@tanstack/react-start";
import { toStoreProduct, type RawProduct, type StoreProduct } from "./printify";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/udc_printify";

/** Public storefront catalogue for the plaza; returns a typed fallback instead of throwing. */
export const storeProducts = createServerFn({ method: "GET" }).handler(async (): Promise<{ items: StoreProduct[]; error: string }> => {
  const lovableKey = process.env["LOVABLE_API_KEY"], connectionKey = process.env["UDC_PRINTIFY_API_KEY"], token = process.env["PRINTIFY_API_TOKEN"];
  // Prefer the Printify connector; fall back to the same API token the HoloMall uses.
  const viaGateway = !!(lovableKey && connectionKey);
  if (!viaGateway && !token) return { items: [], error: "The store isn't connected yet." };
  const base = viaGateway ? GATEWAY_URL : "https://api.printify.com";
  const headers: Record<string, string> = viaGateway
    ? { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": connectionKey ?? "", accept: "application/json" }
    : { Authorization: `Bearer ${token}`, "User-Agent": "XNOVA", accept: "application/json" };
  const read = async (path: string) => {
    const r = await fetch(`${base}${path}`, { headers, signal: AbortSignal.timeout(15000) });
    if (!r.ok) { console.error(`Printify request failed [${r.status}]: ${await r.text()}`); throw new Error(`Store request failed [${r.status}]`); }
    return r.json() as Promise<unknown>;
  };
  try {
    const shops = await read("/v1/shops.json") as { id: number; sales_channel?: string }[];
    const shop = shops.find((s) => s.sales_channel === "storefront") ?? shops[0];
    if (!shop) return { items: [], error: "No Printify shop found." };
    const page = await read(`/v1/shops/${shop.id}/products.json?limit=24`) as { data?: RawProduct[] };
    const items = (page.data ?? []).map(toStoreProduct).filter((p): p is StoreProduct => p !== null).slice(0, 12);
    return { items, error: "" };
  } catch (e) {
    return { items: [], error: e instanceof Error ? e.message : "Store unavailable" };
  }
});
