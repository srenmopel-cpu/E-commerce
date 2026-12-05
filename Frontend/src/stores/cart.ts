import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Product, Variant, Money } from "@/lib/products";

export interface CartItem {
  lineId: string;
  product: Product;
  variantId: string;
  variantTitle: string;
  price: Money;
  quantity: number;
}
interface State {
  items: CartItem[];
  isLoading: boolean;
  error: string | null;
  wishlist: string[];
  toggleWish: (id: string) => void;
  addItem: (p: Product, v: Variant, quantity: number) => Promise<void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  clearCart: () => void;
}

export const useCartStore = create<State>()(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,
      error: null,
      wishlist: [],
      toggleWish: (id) =>
        set({
          wishlist: get().wishlist.includes(id)
            ? get().wishlist.filter((item) => item !== id)
            : [...get().wishlist, id],
        }),
      addItem: async (product, variant, quantity) => {
        if (!variant.availableForSale) return;
        const items = get().items;
        const existing = items.find((item) => item.variantId === variant.id);
        set({
          items: existing
            ? items.map((item) =>
                item.variantId === variant.id
                  ? { ...item, quantity: item.quantity + quantity }
                  : item,
              )
            : [
                ...items,
                {
                  lineId: variant.id,
                  product,
                  variantId: variant.id,
                  variantTitle: variant.title,
                  price: variant.price,
                  quantity,
                },
              ],
          error: null,
        });
      },
      updateQuantity: async (id, quantity) => {
        if (quantity <= 0) {
          await get().removeItem(id);
          return;
        }
        set({
          items: get().items.map((item) => (item.lineId === id ? { ...item, quantity } : item)),
        });
      },
      removeItem: async (id) =>
        set({ items: get().items.filter((item) => item.lineId !== id) }),
      clearCart: () => set({ items: [] }),
    }),
    {
      name: "forme-demo-shopping-v2",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({ items: state.items, wishlist: state.wishlist }),
    },
  ),
);
