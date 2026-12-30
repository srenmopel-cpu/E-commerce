import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Boxes,
  ChartNoAxesCombined,
  CreditCard,
  LayoutDashboard,
  Package,
  Search,
  ShoppingBag,
  Tags,
  Users,
} from "lucide-react";
import { AdminLogout } from "@/components/admin/admin-logout";
import { requireAdminSession } from "@/lib/admin-auth";
import { fetchAdminCustomers, fetchAdminOrders, type ApiCustomer, type ApiOrder } from "@/lib/catalog-api";
import { pageHead } from "@/lib/metadata";

export const Route = createFileRoute("/admin/customers")({
  beforeLoad: requireAdminSession,
  head: () => pageHead("Customers", "Review registered customer accounts and order activity."),
  component: CustomerManagement,
});

function CustomerManagement() {
  const [customers, setCustomers] = useState<ApiCustomer[]>([]);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([fetchAdminCustomers(), fetchAdminOrders()])
      .then(([accounts, purchases]) => { setCustomers(accounts); setOrders(purchases); })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load customers."));
  }, []);

  const rows = useMemo(() => customers
    .filter((customer) => `${customer.name} ${customer.email}`.toLowerCase().includes(query.trim().toLowerCase()))
    .map((customer) => {
      const customerOrders = orders.filter((order) => order.customerEmail?.toLowerCase() === customer.email.toLowerCase());
      return {
        ...customer,
        orderCount: customerOrders.length,
        totalSpent: customerOrders.reduce((total, order) => total + Number(order.total), 0),
        currency: customerOrders[0]?.currency || "USD",
      };
    }), [customers, orders, query]);

  return <main className="admin-layout">
    <aside className="admin-sidebar">
      <Link to="/admin" className="admin-brand"><span className="admin-brand-mark">F</span><span>Pel <small>ADMIN</small></span></Link>
      <span className="admin-nav-label">WORKSPACE</span>
      <Link to="/admin" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}><LayoutDashboard size={17} /> Overview</Link>
      <Link to="/admin/products" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}><Package size={17} /> Products</Link>
      <Link to="/admin/categories" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}><Tags size={17} /> Categories</Link>
      <Link to="/admin/orders" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}><ShoppingBag size={17} /> Orders</Link>
      <Link to="/admin/customers" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}><Users size={17} /> Customers</Link>
      <Link to="/admin/payments" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}><CreditCard size={17} /> Payments</Link>
      <Link to="/admin/reports" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}><ChartNoAxesCombined size={17} /> Reports</Link>
      <Link to="/admin/inventory" className="admin-nav-item" activeOptions={{ exact: true }} activeProps={{ className: "active" }}><Boxes size={17} /> Inventory</Link>
      <AdminLogout />
    </aside>
    <section className="admin-main">
      <header className="admin-topbar"><span>Workspace <span className="admin-crumb">/ Customers</span></span><Link to="/" className="admin-store-link">View storefront <ArrowUpRight size={14} /></Link></header>
      <div className="admin-content product-admin-content">
        <div className="admin-heading-row"><div><p className="admin-eyebrow">CUSTOMER ACCOUNTS</p><h1>Customers</h1><p className="admin-subtitle">Review registered accounts and their saved order activity.</p></div><span className="order-count-pill">{customers.length} accounts</span></div>
        {error && <p className="product-form-error" role="alert">{error}</p>}
        <section className="product-panel">
          <div className="product-toolbar"><label className="product-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search customers or email..." aria-label="Search customers" /></label></div>
          <div className="product-table-wrap"><table className="product-table"><thead><tr><th>CUSTOMER</th><th>EMAIL</th><th>ORDERS</th><th>ORDER TOTAL</th></tr></thead><tbody>
            {rows.map((customer) => <tr key={customer.email}><td className="product-cell">{customer.name}</td><td>{customer.email}</td><td>{customer.orderCount}</td><td>{new Intl.NumberFormat("en-US", { style: "currency", currency: customer.currency }).format(customer.totalSpent)}</td></tr>)}
            {!rows.length && <tr><td colSpan={4}><div className="product-empty"><Users size={24} /><strong>{customers.length ? "No matching customers" : "No customer accounts yet"}</strong><span>{customers.length ? "Try a different search." : "Registered customer accounts will appear here."}</span></div></td></tr>}
          </tbody></table></div>
          <div className="product-pagination"><span>Showing <strong>{rows.length}</strong> customer accounts</span><span>Source: registered accounts and saved orders</span></div>
        </section>
      </div>
    </section>
  </main>;
}
