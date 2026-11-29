import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEMO_PRODUCTS, type CartItem, type Product } from "./boutique-types";

export type RoomId = "atrium" | "men" | "women" | "accessories";

interface State {
  imported: Product[];
  cart: CartItem[];
  selectedId: string | null;
  hovered: string | null;
  room: RoomId;
  entered: boolean;
  printifyToken: string;
  printifyShopId: string;
  setImported: (p: Product[]) => void;
  clearImported: () => void;
  setPrintify: (token: string, shopId: string) => void;
  select: (id: string | null) => void;
  setHovered: (name: string | null) => void;
  setRoom: (r: RoomId) => void;
  setEntered: (v: boolean) => void;
  addToCart: (productId: string, size: string) => void;
  setQty: (productId: string, size: string, qty: number) => void;
}

export const useBoutique = create<State>()(
  persist(
    (set) => ({
      imported: [],
      cart: [],
      selectedId: null,
      hovered: null,
      room: "atrium",
      entered: false,
      printifyToken: "",
      printifyShopId: "",
      setImported: (imported) => set({ imported }),
      clearImported: () => set({ imported: [] }),
      setPrintify: (printifyToken, printifyShopId) => set({ printifyToken, printifyShopId }),
      select: (selectedId) => set({ selectedId }),
      setHovered: (hovered) => set({ hovered }),
      setRoom: (room) => set({ room }),
      setEntered: (entered) => set({ entered }),
      addToCart: (productId, size) =>
        set((s) => {
          const ex = s.cart.find((c) => c.productId === productId && c.size === size);
          if (ex) return { cart: s.cart.map((c) => (c === ex ? { ...c, qty: c.qty + 1 } : c)) };
          return { cart: [...s.cart, { productId, size, qty: 1 }] };
        }),
      setQty: (productId, size, qty) =>
        set((s) => ({
          cart: s.cart
            .map((c) => (c.productId === productId && c.size === size ? { ...c, qty } : c))
            .filter((c) => c.qty > 0),
        })),
    }),
    {
      name: "anomalyxis-boutique",
      partialize: (s) => ({ imported: s.imported, cart: s.cart, printifyToken: s.printifyToken, printifyShopId: s.printifyShopId }),
    },
  ),
);

export function useAllProducts(): Product[] {
  const imported = useBoutique((s) => s.imported);
  return imported.length ? [...DEMO_PRODUCTS.filter((p) => p.collection === "atrium"), ...imported, ...DEMO_PRODUCTS.filter((p) => p.collection !== "atrium")] : DEMO_PRODUCTS;
}
