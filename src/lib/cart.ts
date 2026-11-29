import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  key: string; productId: string; variantId: number; title: string; variantTitle: string;
  price: number; image: string; url: string; qty: number;
};

export function cartSubtotal(items: CartItem[]) {
  return items.reduce((s, i) => s + i.price * i.qty, 0);
}
export function formatPrice(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

type CartState = {
  items: CartItem[];
  add: (item: Omit<CartItem, "key">) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item) =>
        set((s) => {
          const key = `${item.productId}:${item.variantId}`;
          const existing = s.items.find((i) => i.key === key);
          if (existing) return { items: s.items.map((i) => (i.key === key ? { ...i, qty: Math.min(99, i.qty + item.qty) } : i)) };
          return { items: [...s.items, { ...item, key }] };
        }),
      setQty: (key, qty) =>
        set((s) => ({ items: s.items.map((i) => (i.key === key ? { ...i, qty: Math.max(1, Math.min(99, qty)) } : i)) })),
      remove: (key) => set((s) => ({ items: s.items.filter((i) => i.key !== key) })),
      clear: () => set({ items: [] }),
    }),
    { name: "holomall-cart", skipHydration: true },
  ),
);
