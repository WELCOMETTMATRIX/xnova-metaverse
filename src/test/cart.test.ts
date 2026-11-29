import { describe, expect, it, beforeEach } from "vitest";
import { useCart, cartSubtotal } from "@/lib/cart";

const base = { productId: "p1", variantId: 1, title: "Hoodie", variantTitle: "M", price: 2500, image: "", url: "" };

describe("cart", () => {
  beforeEach(() => useCart.getState().clear());
  it("merges the same variant and sums quantities", () => {
    useCart.getState().add({ ...base, qty: 1 });
    useCart.getState().add({ ...base, qty: 2 });
    expect(useCart.getState().items).toHaveLength(1);
    expect(useCart.getState().items[0]?.qty).toBe(3);
  });
  it("computes subtotal across items", () => {
    useCart.getState().add({ ...base, qty: 2 });
    useCart.getState().add({ ...base, variantId: 2, price: 1000, qty: 1 });
    expect(cartSubtotal(useCart.getState().items)).toBe(6000);
  });
});
