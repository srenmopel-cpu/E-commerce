import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  LayoutDashboard,
  Package,
  Search,
  ShoppingBag,
  Tags,
  Users,
  X,
  Printer,
  MapPin,
  CreditCard,
  Boxes,
  ChartNoAxesCombined,
} from "lucide-react";
import { pageHead } from "@/lib/metadata";
import { money } from "@/lib/products";
import { useCartStore, type Order, type OrderStatus } from "@/stores/cart";
import { AdminLogout } from "@/components/admin/admin-logout";
import { requireAdminSession } from "@/lib/admin-auth";
import { fetchAdminOrders, toStoreOrder } from "@/lib/catalog-api";

export const Route = createFileRoute("/admin/orders")({
  beforeLoad: requireAdminSession,
  head: () => pageHead("Order management", "Search, review, and update store orders."),
  component: OrderManagement,
});

const statuses: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
];
const dateLabel = (date: string) =>
  new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function OrderManagement() {
  const orders = useCartStore((state) => state.orders);
  const updateOrderStatus = useCartStore((state) => state.updateOrderStatus);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All statuses");
  const [selected, setSelected] = useState<Order | null>(null);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    void fetchAdminOrders().then((rows) => useCartStore.setState({ orders: rows.map(toStoreOrder) }))
      .catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Could not load orders."));
  }, []);
  const visible = useMemo(
    () =>
      orders.filter((order) => {
        const customer = order.customerName ?? "Guest customer";
        const matches =
          `${order.id} ${customer} ${order.customerEmail ?? ""} ${order.items.map((item) => item.product.title).join(" ")}`
            .toLowerCase()
            .includes(query.trim().toLowerCase());
        return matches && (filter === "All statuses" || order.status === filter);
      }),
    [orders, query, filter],
  );
  const counts = statuses.map((status) => ({
    status,
    count: orders.filter((order) => order.status === status).length,
  }));

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand">
          <span className="admin-brand-mark">F</span>
          <span>
            Pel <small>ADMIN</small>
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
            Workspace <span className="admin-crumb">/ Orders</span>
          </span>
          <Link to="/" className="admin-store-link">
            View storefront <ArrowUpRight size={14} />
          </Link>
        </header>
        <div className="admin-content product-admin-content">
          <div className="admin-heading-row">
            <div>
              <p className="admin-eyebrow">STORE OPERATIONS</p>
              <h1>Orders</h1>
              <p className="admin-subtitle">Review purchases and keep fulfillment moving.</p>
            </div>
            <span className="order-count-pill">{orders.length} total orders</span>
          </div>
          <div className="order-status-summary">
            {counts.map(({ status, count }) => (
              <div key={status}>
                <span>{status}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
          {loadError && <p role="alert" className="admin-subtitle">{loadError}</p>}
          <section className="product-panel order-panel">
            <div className="product-toolbar">
              <label className="product-search">
                <Search size={16} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search order, customer, or productâ€¦"
                  aria-label="Search orders"
                />
                {query && (
                  <button onClick={() => setQuery("")} aria-label="Clear search">
                    <X size={15} />
                  </button>
                )}
              </label>
              <div className="product-filters">
                <select
                  aria-label="Filter by order status"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                >
                  <option>All statuses</option>
                  {statuses.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="product-table-wrap">
              <table className="product-table order-table">
                <thead>
                  <tr>
                    <th>ORDER</th>
                    <th>CUSTOMER</th>
                    <th>PRODUCTS</th>
                    <th>TOTAL</th>
                    <th>PAYMENT</th>
                    <th>STATUS</th>
                    <th>DATE</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <button className="order-id-link" onClick={() => setSelected(order)}>
                          {order.id}
                        </button>
                      </td>
                      <td>
                        <strong>{order.customerName || "Guest customer"}</strong>
                        <span className="order-subtext">
                          {order.customerEmail || "Customer details unavailable"}
                        </span>
                      </td>
                      <td>
                        <strong>
                          {order.items.length} {order.items.length === 1 ? "item" : "items"}
                        </strong>
                        <span className="order-subtext order-product-names">
                          {order.items.map((item) => item.product.title).join(", ")}
                        </span>
                      </td>
                      <td>
                        <strong>{money(order.total)}</strong>
                      </td>
                      <td>
                        <strong>
                          {order.paymentMethod === "Online" ? "Online" : "Cash on delivery"}
                        </strong>
                        <span className="order-subtext">
                          {order.paymentStatus || "Due on delivery"}
                        </span>
                      </td>
                      <td>
                        <select
                          className={`order-status-select ${order.status.toLowerCase()}`}
                          aria-label={`Update status for ${order.id}`}
                          value={order.status}
                          onChange={(event) => {
                            void updateOrderStatus(order.id, event.target.value as OrderStatus).catch(() => {});
                          }}
                        >
                          {statuses.map((status) => (
                            <option key={status}>{status}</option>
                          ))}
                        </select>
                      </td>
                      <td>{dateLabel(order.createdAt)}</td>
                      <td>
                        <button className="order-view-button" onClick={() => setSelected(order)}>
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!visible.length && (
                    <tr>
                      <td colSpan={8}>
                        <div className="product-empty">
                          <ShoppingBag size={24} />
                          <strong>{orders.length ? "No matching orders" : "No orders yet"}</strong>
                          <span>
                            {orders.length
                              ? "Try another search or status filter."
                              : "Orders placed in this browser will appear here."}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="product-pagination">
              <span>
                Showing <strong>{visible.length}</strong> of <strong>{orders.length}</strong> orders
              </span>
            </div>
          </section>
        </div>
      </section>
      {selected && (
        <div
          className="product-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <section
            className="product-modal order-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-detail-title"
          >
            <header>
              <div>
                <p className="admin-eyebrow">ORDER DETAILS</p>
                <h2 id="order-detail-title">{selected.id}</h2>
                <span className="order-subtext">
                  Placed {new Date(selected.createdAt).toLocaleString()}
                </span>
              </div>
              <button
                className="product-modal-close"
                onClick={() => setSelected(null)}
                aria-label="Close order details"
              >
                <X size={18} />
              </button>
            </header>
            <div className="order-detail-body">
              <section className="order-detail-block">
                <h3>
                  <Users size={15} /> Customer
                </h3>
                <strong>{selected.customerName || "Guest customer"}</strong>
                <span>
                  {selected.customerEmail || "Contact details unavailable in demo checkout"}
                </span>
              </section>
              <section className="order-detail-block">
                <h3>
                  <MapPin size={15} /> Shipping address
                </h3>
                <span>{selected.shippingAddress || "Address not collected in demo checkout"}</span>
              </section>
              <section className="order-detail-block">
                <h3>
                  <CreditCard size={15} /> Payment
                </h3>
                <div>
                  <span>Method</span>
                  <strong>
                    {selected.paymentMethod === "Online"
                      ? "Online payment"
                      : "Cash on delivery"}
                  </strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>{selected.paymentStatus || "Due on delivery"}</strong>
                </div>
              </section>
              <section className="order-detail-block">
                <h3>
                  <Package size={15} /> Products
                </h3>
                {selected.items.map((item) => (
                  <div className="order-detail-product" key={item.lineId}>
                    <span>
                      {item.product.title}
                      <small>
                        {item.variantTitle} Â· Qty {item.quantity}
                      </small>
                    </span>
                    <strong>
                      {money({
                        amount: (Number(item.price.amount) * item.quantity).toFixed(2),
                        currencyCode: item.price.currencyCode,
                      })}
                    </strong>
                  </div>
                ))}
                <div className="order-detail-total">
                  <span>Total amount</span>
                  <strong>{money(selected.total)}</strong>
                </div>
              </section>
              <label className="order-status-field">
                Order status
                <select
                  className={`order-status-select ${selected.status.toLowerCase()}`}
                  value={selected.status}
                  onChange={(event) => {
                    const status = event.target.value as OrderStatus;
                    void updateOrderStatus(selected.id, status).then(() => {
                      setSelected({ ...selected, status });
                    }).catch(() => {});
                  }}
                >
                  {statuses.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </label>
            </div>
            <footer className="order-detail-footer">
              <button className="order-print-button" onClick={() => window.print()}>
                <Printer size={15} /> Print invoice
              </button>
              <button className="order-close-button" onClick={() => setSelected(null)}>
                Done
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
