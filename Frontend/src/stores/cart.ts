import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Product, Variant, Money } from "@/lib/products";
import { API_BASE_URL } from "@/lib/utils";
import { getAdminToken, getCustomerToken, toStoreOrder } from "@/lib/catalog-api";

export interface CartItem {
  lineId: string;
  product: Product;
  variantId: string;
  variantTitle: string;
  price: Money;
  quantity: number;
}
export type OrderStatus =
  "Pending" | "Confirmed" | "Processing" | "Shipped" | "Delivered";
export type PaymentMethod = "COD" | "Online";
export type PaymentStatus = "Due on delivery" | "Pending verification" | "Verified";

async function orderError(response: Response) {
  const raw = await response.text();
  if (raw) {
    try {
      const payload: unknown = JSON.parse(raw);
      if (payload && typeof payload === "object") {
        const body = payload as Record<string, unknown>;
        for (const key of ["detail", "message", "error"]) {
          const value = body[key];
          if (typeof value === "string" && value && value !== "Internal Server Error") {
            return value;
          }
        }
      } else if (typeof payload === "string") {
        return payload;
      }
    } catch {
      // Fall through to a friendly status based message for non-JSON responses.
    }
  }

  if (response.status === 401) return "Your session expired. Sign in again, then place your order.";
  if (response.status === 409) return "The order could not be placed because product availability changed. Review your bag and try again.";
  if (response.status >= 500) return "The store could not save your order right now. Please try again in a moment.";
  return `The order could not be placed (error ${response.status}). Please review your bag and try again.`;
}

export interface Order {
  id: string;
  createdAt: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  items: CartItem[];
  total: Money;
  customerName?: string;
  customerEmail?: string;
  shippingAddress?: string;
}
interface State {
  items: CartItem[];
  orders: Order[];
  isLoading: boolean;
  error: string | null;
  wishlist: string[];
  toggleWish: (id: string) => void;
  addItem: (p: Product, v: Variant, quantity: number) => Promise<void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  clearCart: () => void;
  placeOrder: (paymentMethod: PaymentMethod) => Promise<string | null>;
  verifyPayment: (orderId: string) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

export const useCartStore = create<State>()(
  persist(
    (set, get) => ({
      items: [],
      orders: [],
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
        const amountToAdd = Math.floor(quantity);
        if (!variant.availableForSale || !Number.isFinite(amountToAdd) || amountToAdd < 1) return;
        const items = get().items;
        const existing = items.find((item) => item.variantId === variant.id);
        set({
          items: existing
            ? items.map((item) =>
                item.variantId === variant.id
                  ? { ...item, quantity: item.quantity + amountToAdd }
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
                  quantity: amountToAdd,
                },
              ],
          error: null,
        });
      },
      updateQuantity: async (id, quantity) => {
        if (!Number.isFinite(quantity) || quantity <= 0) {
          await get().removeItem(id);
          return;
        }
        const nextQuantity = Math.floor(quantity);
        if (nextQuantity < 1) {
          await get().removeItem(id);
          return;
        }
        set({
          items: get().items.map((item) =>
            item.lineId === id ? { ...item, quantity: nextQuantity } : item,
          ),
        });
      },
      removeItem: async (id) => {
        set({ items: get().items.filter((item) => item.lineId !== id) });
      },
      clearCart: () => set({ items: [] }),
      placeOrder: async (paymentMethod) => {
        const items = get().items;
        if (!items.length) return null;
        set({ isLoading: true, error: null });
        try {
          const token = getCustomerToken();
          const response = await fetch(`${API_BASE_URL}/api/orders`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
              paymentMethod,
              items: items.map((item) => ({
                lineId: item.lineId,
                productHandle: item.product.handle,
                variantId: item.variantId,
                variantTitle: item.variantTitle,
                quantity: item.quantity,
              })),
            }),
          });
          if (!response.ok) throw new Error(await orderError(response));
          const savedOrder = toStoreOrder(await response.json());
          set((state) => ({ orders: [savedOrder, ...state.orders], items: [], isLoading: false, error: null }));
          return savedOrder.id;
        } catch (error) {
          set({ isLoading: false, error: error instanceof Error ? error.message : "Could not save order." });
          return null;
        }
      },
      verifyPayment: (orderId) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId && order.paymentMethod === "Online"
              ? { ...order, paymentStatus: "Verified" }
              : order,
          ),
        })),
      updateOrderStatus: async (orderId, status) => {
        const previous = get().orders.find((order) => order.id === orderId);
        if (previous) set((state) => ({
          orders: state.orders.map((order) => order.id === orderId ? { ...order, status } : order),
        }));
        try {
          const response = await fetch(`${API_BASE_URL}/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              ...(getAdminToken() ? { Authorization: `Bearer ${getAdminToken()}` } : {}),
            },
            body: JSON.stringify({ status }),
          });
          if (!response.ok) throw new Error(await response.text() || "Could not update order status");
        } catch (error) {
          if (previous) set((state) => ({
            orders: state.orders.map((order) => order.id === orderId ? previous : order),
            error: error instanceof Error ? error.message : "Could not update order status",
          }));
          throw error;
        }
      },
    }),
    {
      name: "forme-demo-shopping-v2",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        items: state.items,
        orders: state.orders,
        wishlist: state.wishlist,
      }),
    },
  ),
);
