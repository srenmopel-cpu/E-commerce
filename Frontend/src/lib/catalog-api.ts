import type { Product } from "@/lib/products";
import { getSession } from "@/lib/session";

export type ApiProduct = {
  id: number;
  handle: string;
  title: string;
  description: string | null;
  productType: string | null;
  price: number;
  currency: string;
  imageUrl: string | null;
  imageAlt: string | null;
  stock: number;
  active: boolean;
  createdAt: string;
};

const apiBase = (import.meta.env["VITE_API_URL"]?.trim() || "http://localhost:8081").replace(
  /\/+$/,
  "",
);

export function getAdminToken() {
  return getSession("admin")?.token ?? null;
}

export function getCustomerToken() {
  return getSession("customer")?.token ?? null;
}

export function toStoreProduct(item: ApiProduct): Product {
  const price = { amount: item.price.toFixed(2), currencyCode: item.currency || "USD" };
  const variant = {
    id: `backend-${item.id}-default`,
    title: "Default Title",
    price,
    compareAtPrice: null,
    availableForSale: item.stock > 0,
    selectedOptions: [],
  };
  return {
    id: `backend-${item.id}`,
    handle: item.handle,
    title: item.title,
    description: item.description ?? "",
    productType: item.productType ?? "",
    tags: [],
    createdAt: item.createdAt,
    images: {
      edges: item.imageUrl ? [{ node: { url: item.imageUrl, altText: item.imageAlt } }] : [],
    },
    variants: { edges: [{ node: variant }] },
    priceRange: { minVariantPrice: price },
  };
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = path.startsWith("/admin/")
    ? getAdminToken()
    : path.startsWith("/orders")
      ? getCustomerToken()
      : null;
  let response: Response;
  try {
    response = await fetch(`${apiBase}/api${path}`, {
      ...init,
      headers: {
        ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new Error(
      `Cannot reach the backend at ${apiBase}. Make sure it is running and restart it after backend code changes. If it is running, check that CORS allows this frontend address.`,
    );
  }
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Catalog request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function uploadProductImage(file: File) {
  const data = new FormData();
  data.append("file", file);
  const result = await request<{ imageUrl: string }>("/admin/uploads", {
    method: "POST",
    body: data,
  });
  return `${apiBase}${result.imageUrl}`;
}

export const fetchAdminProducts = () => request<ApiProduct[]>("/admin/products");
export const createProduct = (value: Omit<ApiProduct, "id" | "createdAt">) =>
  request<ApiProduct>("/admin/products", { method: "POST", body: JSON.stringify(value) });
export const updateProduct = (id: number, value: Omit<ApiProduct, "id" | "createdAt">) =>
  request<ApiProduct>(`/admin/products/${id}`, { method: "PUT", body: JSON.stringify(value) });
export const deleteProduct = (id: number) =>
  request<void>(`/admin/products/${id}`, { method: "DELETE" });
export const fetchStoreProducts = async () =>
  (await request<ApiProduct[]>("/products")).map(toStoreProduct);
export const fetchStoreProduct = async (handle: string) =>
  toStoreProduct(await request<ApiProduct>(`/products/${encodeURIComponent(handle)}`));

export type ApiCategory = { id: number; name: string; description: string | null; active: boolean };
export const fetchAdminCategories = () => request<ApiCategory[]>("/admin/categories");
export const createCategory = (value: Omit<ApiCategory, "id">) =>
  request<ApiCategory>("/admin/categories", { method: "POST", body: JSON.stringify(value) });
export const updateCategory = (id: number, value: Omit<ApiCategory, "id">) =>
  request<ApiCategory>(`/admin/categories/${id}`, { method: "PUT", body: JSON.stringify(value) });
export const deleteCategory = (id: number) =>
  request<void>(`/admin/categories/${id}`, { method: "DELETE" });

export type ApiOrder = {
  id: string;
  createdAt: string;
  status: string;
  paymentMethod: "COD" | "Online";
  paymentStatus: string;
  total: number;
  currency: string;
  customerEmail: string | null;
  customerName: string | null;
  shippingAddress: string | null;
  itemsJson?: string;
  items?: {
    lineId?: string;
    productHandle?: string;
    productTitle?: string;
    variantId?: string;
    variantTitle?: string;
    price?: number | string;
    currency?: string;
    quantity?: number;
  }[];
};
export const fetchAdminOrders = () => request<ApiOrder[]>("/admin/orders");
export type ApiCustomer = { email: string; name: string };
export const fetchAdminCustomers = () => request<ApiCustomer[]>("/admin/customers");
export const fetchCustomerOrders = () => request<ApiOrder[]>("/orders");
export const fetchCustomerOrder = (id: string) =>
  request<ApiOrder>(`/orders/${encodeURIComponent(id)}`);
export function toStoreOrder(row: ApiOrder) {
  const currencyCode = row.currency || "USD";
  let orderItems = row.items ?? [];
  if (!orderItems.length && row.itemsJson) {
    try {
      orderItems = JSON.parse(row.itemsJson) as NonNullable<ApiOrder["items"]>;
    } catch {
      orderItems = [];
    }
  }
  return {
    id: row.id,
    createdAt: row.createdAt,
    status: row.status as import("@/stores/cart").OrderStatus,
    paymentMethod: row.paymentMethod,
    paymentStatus: row.paymentStatus as import("@/stores/cart").PaymentStatus,
    total: { amount: String(row.total), currencyCode },
    ...(row.customerName != null ? { customerName: row.customerName } : {}),
    ...(row.customerEmail != null ? { customerEmail: row.customerEmail } : {}),
    ...(row.shippingAddress != null ? { shippingAddress: row.shippingAddress } : {}),
    items: (orderItems ?? []).map((item, index) => {
      const price = {
        amount: String(item.price ?? 0),
        currencyCode: item.currency ?? currencyCode,
      };
      return {
        lineId: String(item.lineId ?? `${row.id}-${index}`),
        variantId: String(item.variantId ?? "default"),
        variantTitle: String(item.variantTitle ?? "Default Title"),
        quantity: Number(item.quantity ?? 1),
        price,
        product: {
          id: String(item.productHandle ?? item.productTitle ?? index),
          handle: String(item.productHandle ?? ""),
          title: String(item.productTitle ?? "Product"),
          description: "",
          productType: "",
          tags: [],
          createdAt: row.createdAt,
          images: { edges: [] },
          variants: { edges: [] },
          priceRange: { minVariantPrice: price },
        },
      };
    }),
  } satisfies import("@/stores/cart").Order;
}
export const updateAdminOrderStatus = (id: string, status: string) =>
  request<ApiOrder>(`/admin/orders/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
export const verifyAdminPayment = (id: string) =>
  request<ApiOrder>(`/admin/orders/${encodeURIComponent(id)}/verify-payment`, { method: "POST" });

export type ApiPayment = {
  id: number;
  orderId: string;
  method: string;
  status: string;
  amount: number;
  currency: string;
  createdAt: string;
};
export const fetchAdminPayments = () => request<ApiPayment[]>("/admin/payments");
export const requestAdminRefund = (orderId: string) =>
  request<ApiPayment>(`/admin/payments/${encodeURIComponent(orderId)}/refund`, { method: "POST" });

export type ApiStockChange = {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  previousStock: number;
  newStock: number;
  changeAmount: number;
  reason: string;
  createdAt: string;
};
export const fetchStockHistory = () => request<ApiStockChange[]>("/admin/inventory/history");
export const adjustStock = (
  productId: number,
  previousStock: number,
  newStock: number,
  reason: string,
) =>
  request<ApiStockChange>("/admin/inventory/adjust", {
    method: "POST",
    body: JSON.stringify({ productId, previousStock, newStock, reason }),
  });
