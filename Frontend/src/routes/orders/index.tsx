import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, PackageCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/products";
import { pageHead } from "@/lib/metadata";
import { useCartStore } from "@/stores/cart";
import { useEffect, useState } from "react";
import { fetchCustomerOrders, toStoreOrder } from "@/lib/catalog-api";
import { requireCustomerSession } from "@/lib/customer-auth";

export const Route = createFileRoute("/orders/")({
  beforeLoad: requireCustomerSession,
  head: () => pageHead("Order history", "Review your demo orders and their status."),
  component: OrderHistory,
});

function OrderHistory() {
  const orders = useCartStore((state) => state.orders);
  const [error, setError] = useState("");
  useEffect(() => {
    useCartStore.setState({ orders: [] });
    void fetchCustomerOrders()
      .then((rows) => useCartStore.setState({ orders: rows.map(toStoreOrder) }))
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load orders."));
  }, []);

  return (
    <main className="page-container narrow-page">
      <p className="eyebrow">YOUR ACCOUNT</p>
      <h1>Order history.</h1>
      <p className="page-intro">Orders linked to your customer account appear here.</p>
      {error && <p className="error-message" role="alert">{error}</p>}
      {orders.length ? (
        <div className="order-list">
          {orders.map((order) => (
            <article className="order-card" key={order.id}>
              <div>
                <p className="eyebrow">{new Date(order.createdAt).toLocaleDateString()}</p>
                <h2>{order.id}</h2>
                <p>
                  {order.items.length} {order.items.length === 1 ? "item" : "items"}
                </p>
                <p>
                  Payment: {order.paymentMethod === "Online" ? "Online" : "Cash on Delivery"} ·{" "}
                  {order.paymentStatus ?? "Due on delivery"}
                </p>
              </div>
              <div className="order-card-meta">
                <span className="order-status">
                  <PackageCheck size={15} />
                  {order.status}
                </span>
                <strong>{money(order.total)}</strong>
                <Button asChild variant="outline">
                  <Link to="/orders/$orderId" params={{ orderId: order.id }}>
                    View details <ArrowUpRight />
                  </Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <PackageCheck strokeWidth={1} />
          <h3>No orders yet</h3>
          <p>Orders you place in this demo will appear here.</p>
          <Button asChild>
            <Link to="/shop" search={{}}>
              Explore the collection <ArrowUpRight />
            </Link>
          </Button>
        </div>
      )}
    </main>
  );
}
