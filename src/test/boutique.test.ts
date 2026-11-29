import { describe, expect, it } from "vitest";
import { cartCount, fromCatalog, type CatalogLike } from "@/lib/boutique-types";

const item = (id: string, title: string, minPrice = 2500): CatalogLike => ({
  id, title, description: "<p>Soft <b>cotton</b></p>", minPrice, tags: [], images: [{ src: `https://x/${id}.png` }],
  options: [{ name: "Sizes", values: [{ title: "S" }, { title: "M" }] }],
});

describe("boutique catalog", () => {
  it("uses real store products: price in dollars, sizes and image", () => {
    const [p] = fromCatalog([item("a", "Mens Hoodie", 4599)]);
    expect(p).toMatchObject({ id: "a", price: 45.99, sizes: ["S", "M"], image: "https://x/a.png", source: "printify", description: "Soft cotton" });
  });
  it("puts the first four garments on the runway and bags in accessories", () => {
    const list = fromCatalog([item("1", "Tee"), item("2", "Tee"), item("3", "Tee"), item("4", "Tee"), item("5", "Tote bag"), item("6", "Mens Tee")]);
    expect(list.slice(0, 4).every((p) => p.collection === "atrium")).toBe(true);
    expect(list[4]!.collection).toBe("accessories");
    expect(list[5]!.collection).toBe("men");
  });
  it("counts bag items", () => {
    expect(cartCount([{ productId: "a", size: "M", qty: 2 }, { productId: "b", size: "S", qty: 3 }])).toBe(5);
  });
});
