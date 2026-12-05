import { useEffect } from "react";
import { useCartStore } from "@/stores/cart";
export function useCartHydration() {
  useEffect(() => {
    void useCartStore.persist?.rehydrate();
  }, []);
}
