export type StockChange = {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  previousStock: number;
  newStock: number;
  change: number;
  reason: string;
  createdAt: string;
};

export const INVENTORY_PRODUCTS_KEY = "forme_admin_products_v1";
export const INVENTORY_HISTORY_KEY = "forme_inventory_history_v1";
export const LOW_STOCK_THRESHOLD = 5;

export function recordStockChange(
  product: { id: string; name: string; sku: string },
  previousStock: number,
  newStock: number,
  reason: string,
) {
  if (previousStock === newStock) return;
  try {
    const saved = localStorage.getItem(INVENTORY_HISTORY_KEY);
    const history: StockChange[] = saved ? JSON.parse(saved) : [];
    history.unshift({
      id: `STK-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      previousStock,
      newStock,
      change: newStock - previousStock,
      reason,
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem(INVENTORY_HISTORY_KEY, JSON.stringify(history.slice(0, 500)));
  } catch {
    /* Stock remains saved in the catalog if browser history storage is unavailable. */
  }
}
