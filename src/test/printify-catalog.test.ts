import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

import { fetchCatalog } from "@/lib/mall-printify.server";

const STOREFRONT_SHOP = 13519035;

function rawProduct(over: Record<string, unknown>) {
  return {
    id: "31724917",
    title: "Red Tropical Palm Pattern Hoodie",
    description: "<p>Bold colour.</p>",
    visible: true,
    is_deleted: false,
    options: [{ name: "Size", type: "size", values: [{ id: 1, title: "S" }, { id: 2, title: "L" }] }],
    variants: [
      { id: 11, title: "S", price: 10503, is_enabled: true, is_available: true, options: [1] },
      { id: 12, title: "L", price: 11200, is_enabled: true, is_available: true, options: [2] },
      { id: 13, title: "XL", price: 900, is_enabled: false, is_available: true, options: [] },
    ],
    images: [{ src: "https://img.example/a.jpg", variant_ids: [11], is_default: true }],
    ...over,
  };
}

describe("Printify catalog", () => {
  let calls: { url: string; auth: string | undefined }[];

  beforeEach(() => {
    calls = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: { headers?: Record<string, string> }) => {
      calls.push({ url, auth: init?.headers?.["Authorization"] });
      if (url === "https://api.printify.com/v1/shops.json") {
        return {
          ok: true,
          json: async () => [
            { id: 18404334, title: "MEMEXCORP", sales_channel: "shopify" },
            { id: STOREFRONT_SHOP, title: "MEMEXCORP", sales_channel: "storefront" },
          ],
        };
      }
      if (url === `https://api.printify.com/v1/shops/${STOREFRONT_SHOP}/products.json?limit=50&page=1`) {
        return {
          ok: true,
          json: async () => ({
            data: [
              rawProduct({}),
              rawProduct({ id: "hidden", title: "Hidden", visible: false }),
              rawProduct({ id: "gone", title: "Gone", is_deleted: true }),
              rawProduct({ id: "novariant", title: "No variants", variants: [] }),
            ],
            last_page: 1,
          }),
        };
      }
      return { ok: true, json: async () => ({ data: [], last_page: 1 }) };
    }));
  });

  afterEach(() => vi.unstubAllGlobals());

  it("asks Printify for the MEMEXCORP storefront shop with the token", async () => {
    await fetchCatalog("tok-123");

    expect(calls[0]?.url).toBe("https://api.printify.com/v1/shops.json");
    expect(calls[0]?.auth).toBe("Bearer tok-123");
    expect(calls[1]?.url).toContain(`/shops/${STOREFRONT_SHOP}/products.json`);
  });

  it("keeps only visible, non-deleted products that have an enabled variant", async () => {
    const res = await fetchCatalog("tok-123");

    expect(res.error).toBeUndefined();
    expect(res.products.map((p) => p.id)).toEqual(["31724917"]);
  });

  it("prices a product at its cheapest enabled variant", async () => {
    const res = await fetchCatalog("tok-123");

    expect(res.products[0]?.minPrice).toBe(10503);
    expect(res.products[0]?.variants.map((v) => v.id)).toEqual([11, 12]);
  });

  it("links Buy now to the product's page on the MEMEX store", async () => {
    const res = await fetchCatalog("tok-123");

    expect(res.products[0]?.url).toBe("https://memexcorp.printify.me/product/31724917");
  });

  it("reports a clear error when no token is configured", async () => {
    const res = await fetchCatalog(undefined);

    expect(res.products).toEqual([]);
    expect(res.error).toBe("Store connection is not configured.");
  });
});
