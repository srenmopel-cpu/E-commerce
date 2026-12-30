import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowUpRight, PackageCheck, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchCustomerOrders, toStoreOrder } from "@/lib/catalog-api";
import { requireCustomerSession } from "@/lib/customer-auth";
import { money } from "@/lib/products";
import { pageHead } from "@/lib/metadata";
import { useCartStore } from "@/stores/cart";
import { getSession } from "@/lib/session";

export const Route = createFileRoute("/customer")({
  beforeLoad: requireCustomerSession,
  head: () => pageHead("Customer dashboard", "Review your account and recent orders."),
  component: CustomerDashboard,
});

function CustomerDashboard() {
  const [name, setName] = useState("Customer");
  const [error, setError] = useState("");
  const orders = useCartStore((state) => state.orders);
  useEffect(() => {
    useCartStore.setState({ orders: [] });
    const session = getSession("customer");
    if (session) setName(session.name);
    void fetchCustomerOrders()
      .then((rows) => useCartStore.setState({ orders: rows.map(toStoreOrder) }))
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load orders."));
  }, []);

  return (
    <main className="page-container narrow-page">
      <p className="eyebrow">គណនីអតិថិជន · CUSTOMER ACCOUNT</p>
      <h1>Welcome, {name.split(" ")[0]}.</h1>
      <p className="page-intro">Your account, recent orders, and delivery updates.</p>
      <div className="account-dashboard-links">
        <Button asChild variant="outline"><Link to="/shop" search={{}}><ShoppingBag /> Browse products <ArrowUpRight /></Link></Button>
        <Button asChild><Link to="/orders"><PackageCheck /> My orders / ការបញ្ជាទិញរបស់ខ្ញុំ <ArrowUpRight /></Link></Button>
      </div>
      <section className="dashboard-recent-orders">
        <div className="section-heading"><div><p className="eyebrow">RECENT ACTIVITY</p><h2>Latest orders.</h2></div></div>
        {error && <p className="error-message" role="alert">{error}</p>}
        {orders.slice(0, 3).map((order) => (
          <article className="order-card" key={order.id}>
            <div><p className="eyebrow">{new Date(order.createdAt).toLocaleDateString()}</p><h3>{order.id}</h3><p>{order.items.length} item(s) · {order.status}</p></div>
            <div className="order-card-meta"><strong>{money(order.total)}</strong><Button asChild variant="outline"><Link to="/orders/$orderId" params={{ orderId: order.id }}>Track delivery <ArrowUpRight /></Link></Button></div>
          </article>
        ))}
        {!error && orders.length === 0 && <p className="page-intro">No orders yet. Your placed orders will appear here.</p>}
      </section>
    </main>
  );
}
