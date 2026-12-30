import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BadgeCheck, PackageCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/products";
import { pageHead } from "@/lib/metadata";
import { useCartStore } from "@/stores/cart";
import { useEffect, useState } from "react";
import { fetchCustomerOrder, toStoreOrder } from "@/lib/catalog-api";
import { requireCustomerSession } from "@/lib/customer-auth";

export const Route = createFileRoute("/orders/$orderId/")({
  beforeLoad: requireCustomerSession,
  head: () => pageHead("Order details", "View the items and current status for a demo order."),
  component: OrderDetails,
});

function OrderDetails() {
  const { orderId } = Route.useParams();
  const [remoteOrder, setRemoteOrder] = useState<ReturnType<typeof toStoreOrder> | null>(null);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    void fetchCustomerOrder(orderId)
      .then((row) => {
        const saved = toStoreOrder(row);
        setRemoteOrder(saved);
        useCartStore.setState((state) => ({ orders: [saved, ...state.orders.filter((item) => item.id !== saved.id)] }));
      })
      .catch((cause: unknown) => setLoadError(cause instanceof Error ? cause.message : "Could not load order."));
  }, [orderId]);
  const order = remoteOrder;

  if (!order) {
    return (
      <main className="page-container narrow-page">
        <p className="eyebrow">ORDER DETAILS</p>
        <h1>We couldn’t find that order.</h1>
        <p className="page-intro">{loadError || "Loading your order or this order is unavailable."}</p>
        <Button asChild variant="outline">
          <Link to="/orders">
            <ArrowLeft />
            Back to order history
          </Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="page-container narrow-page">
      <p className="eyebrow">ORDER DETAILS</p>
      <h1>{order.id}</h1>
      <p className="page-intro">Placed {new Date(order.createdAt).toLocaleString()}</p>
      <div className="order-detail-status">
        <PackageCheck />
        <span>
          <strong>{order.status}</strong>
          <small>Demo order confirmed</small>
        </span>
      </div>
      <section className="delivery-tracking" aria-label="Delivery tracking">
        <p className="eyebrow">DELIVERY TRACKING · តាមដានការដឹកជញ្ជូន</p>
        <ol>
          {["Pending", "Confirmed", "Processing", "Shipped", "Delivered"].map((status, index, steps) => (
            <li key={status} className={steps.indexOf(order.status) >= index ? "reached" : ""}>
              <span aria-hidden="true" />{status}
            </li>
          ))}
        </ol>
        <p>Current delivery status: <strong>{order.status}</strong></p>
      </section>
      <section className="payment-detail" aria-label="Payment details">
        <div>
          <span>Payment method</span>
          <strong>
            {order.paymentMethod === "Online" ? "Online payment (demo)" : "Cash on Delivery"}
          </strong>
        </div>
        <div>
          <span>Payment status</span>
          <strong>{order.paymentStatus ?? "Due on delivery"}</strong>
        </div>
        {order.paymentMethod === "Online" && order.paymentStatus !== "Verified" && (
          <div className="payment-verification">
            <p>Payment verification is simulated in this demo. No payment has been taken.</p>
            <Button onClick={() => useCartStore.getState().verifyPayment(order.id)}>
              <BadgeCheck /> Verify demo payment
            </Button>
          </div>
        )}
        {order.paymentMethod === "Online" && order.paymentStatus === "Verified" && (
          <p className="payment-verified">
            <BadgeCheck size={16} /> Demo payment verified
          </p>
        )}
      </section>
      <div className="order-items">
        {order.items.map((item) => (
          <div className="order-item" key={item.lineId}>
            {item.product.images.edges[0]?.node.url && (
              <img src={item.product.images.edges[0].node.url} alt={item.product.title} />
            )}
            <div className="flex-1">
              <h2>{item.product.title}</h2>
              {item.variantTitle !== "Default Title" && <p>{item.variantTitle}</p>}
              <p>Quantity: {item.quantity}</p>
            </div>
            <strong>
              {money({
                amount: (
                  (Math.round(Number(item.price.amount) * 100) * item.quantity) /
                  100
                ).toFixed(2),
                currencyCode: item.price.currencyCode,
              })}
            </strong>
          </div>
        ))}
      </div>
      <div className="order-total">
        <span>Order total</span>
        <strong>{money(order.total)}</strong>
      </div>
      <p className="page-intro">Payment verification shown here is for demo purposes only.</p>
      <Button asChild variant="outline">
        <Link to="/orders">
          <ArrowLeft />
          Back to order history
        </Link>
      </Button>
    </main>
  );
}
