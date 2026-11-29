import { describe, expect, it } from "vitest";
import { cartTotal, cartCount, DEMO_PRODUCTS } from "@/lib/boutique-types";

describe("cart", () => {
  it("totals price times quantity", () => {
    const a = DEMO_PRODUCTS[0]!, b = DEMO_PRODUCTS[1]!;
    expect(cartTotal([{ productId: a.id, size: "M", qty: 2 }, { productId: b.id, size: "S", qty: 1 }], DEMO_PRODUCTS)).toBe(a.price * 2 + b.price);
    expect(cartCount([{ productId: a.id, size: "M", qty: 2 }, { productId: b.id, size: "S", qty: 3 }])).toBe(5);
  });
});
