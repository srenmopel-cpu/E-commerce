import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  CreditCard,
  ChartNoAxesCombined,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Tags,
  Users,
} from "lucide-react";
import { pageHead } from "@/lib/metadata";
import { AdminLogout } from "@/components/admin/admin-logout";
import { requireAdminSession } from "@/lib/admin-auth";
import { useEffect, useState } from "react";
import { fetchAdminCustomers, fetchAdminOrders, fetchAdminProducts, toStoreOrder } from "@/lib/catalog-api";
import { useCartStore } from "@/stores/cart";

export const Route = createFileRoute("/admin/")({
  beforeLoad: requireAdminSession,
  head: () => pageHead("Admin dashboard", "Store overview and key business totals."),
  component: AdminDashboard,
});

function AdminDashboard() {
  const [metrics, setMetrics] = useState([
    { label: "Total sales", value: "â€”", note: "Database", icon: ArrowUpRight, tone: "green" },
    { label: "Total orders", value: "â€”", note: "Database", icon: ShoppingBag, tone: "blue" },
    { label: "Total products", value: "â€”", note: "Database", icon: Package, tone: "amber" },
    { label: "Total customers", value: "â€”", note: "Database", icon: Users, tone: "violet" },
  ]);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    Promise.all([fetchAdminOrders(), fetchAdminProducts(), fetchAdminCustomers()])
      .then(([apiOrders, products, customers]) => {
        const orders = apiOrders.map(toStoreOrder);
        useCartStore.setState({ orders });
        const sales = orders.reduce((sum, order) => sum + Number(order.total.amount), 0);
        setMetrics([
          { label: "Total sales", value: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(sales), note: "From saved orders", icon: ArrowUpRight, tone: "green" },
          { label: "Total orders", value: String(orders.length), note: "Saved orders", icon: ShoppingBag, tone: "blue" },
          { label: "Total products", value: String(products.length), note: "Database catalog", icon: Package, tone: "amber" },
          { label: "Total customers", value: String(customers.length), note: "Database records", icon: Users, tone: "violet" },
        ]);
      }).catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Could not load dashboard data."));
  }, []);
  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand">
          <span className="admin-brand-mark">C</span>
          <span>
            CUMT <small>ADMIN</small>
          </span>
        </Link>
        <span className="admin-nav-label">WORKSPACE</span>
        <Link to="/admin" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}>
          <LayoutDashboard size={17} /> Overview
        </Link>
        <Link to="/admin/products" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}>
          <Package size={17} /> Products
        </Link>
        <Link to="/admin/categories" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}>
          <Tags size={17} /> Categories
        </Link>
        <Link to="/admin/orders" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}>
          <ShoppingBag size={17} /> Orders
        </Link>
        <Link to="/admin/customers" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}><Users size={17} /> Customers</Link>
        <Link to="/admin/payments" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}>
          <CreditCard size={17} /> Payments
        </Link>
        <Link to="/admin/reports" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}>
          <ChartNoAxesCombined size={17} /> Reports
        </Link>
        <Link to="/admin/inventory" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}>
          <Boxes size={17} /> Inventory
        </Link>
        <AdminLogout />
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <span>
            Workspace <span className="admin-crumb">/ Overview</span>
          </span>
          <Link to="/" className="admin-store-link">
            View storefront <ArrowUpRight size={14} />
          </Link>
        </header>
        <div className="admin-content">
          <div className="admin-heading-row">
            <div>
              <p className="admin-eyebrow">STORE OVERVIEW</p>
              <h1>Store overview</h1>
              <p className="admin-subtitle">Hereâ€™s whatâ€™s happening with your store today.</p>
            </div>
            <span className="admin-period">
              All time <ArrowDownRight size={14} />
            </span>
          </div>

          <div className="admin-section-title">
            <h2>Store overview</h2>
            <span>Live database data</span>
          </div>
          <div className="admin-metrics">
              {metrics.map(({ label, value, note, icon: Icon, tone }) => (
              <article className="admin-metric-card" key={label}>
                <div className="admin-metric-top">
                  <span>{label}</span>
                  <span className={`admin-metric-icon ${tone}`}>
                    <Icon size={17} />
                  </span>
                </div>
                <strong className="admin-metric-value">{value}</strong>
                <div className="admin-metric-foot">
                  <b className="neutral">Database</b><span>{note}</span>
                </div>
              </article>
            ))}
          </div>

          <section className="admin-welcome-card">
            <div className="admin-welcome-icon">
              <Boxes size={21} />
            </div>
            <div>
              <h2>Your store at a glance</h2>
              <p>
                Dashboard totals are calculated from saved orders, products, and customer records.
              </p>
            </div>
            <Link to="/shop" search={{}} className="admin-welcome-link">
              Browse products <ArrowUpRight size={15} />
            </Link>
          </section>
          {loadError && <p className="product-form-error" role="alert">{loadError}</p>}
        </div>
      </section>
    </main>
  );
}
