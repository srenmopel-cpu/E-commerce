import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Boxes,
  ChartNoAxesCombined,
  CreditCard,
  LayoutDashboard,
  Package,
  RotateCcw,
  Search,
  ShoppingBag,
  Tags,
  X,
  Users,
} from "lucide-react";
import { pageHead } from "@/lib/metadata";
import { money } from "@/lib/products";
import { useCartStore, type Order } from "@/stores/cart";
import { AdminLogout } from "@/components/admin/admin-logout";
import { requireAdminSession } from "@/lib/admin-auth";
import { fetchAdminOrders, fetchAdminPayments, requestAdminRefund, toStoreOrder, verifyAdminPayment } from "@/lib/catalog-api";

export const Route = createFileRoute("/admin/payments")({
  beforeLoad: requireAdminSession,
  head: () => pageHead("Payment management", "Review payment transactions and refund requests."),
  component: PaymentManagement,
});

type RefundState = Record<string, "Requested" | "Completed">;
const dateLabel = (date: string) =>
  new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const transactionRef = (order: Order) =>
  `TXN-${order.id
    .replace(/[^A-Z0-9]/gi, "")
    .slice(-10)
    .toUpperCase()}`;

const formatVolume = (orders: Order[]) => {
  const totals = new Map<string, number>();
  for (const order of orders) {
    const currency = order.total.currencyCode || "USD";
    totals.set(currency, (totals.get(currency) ?? 0) + Number(order.total.amount));
  }
  if (!totals.size) return money({ amount: "0.00", currencyCode: "USD" });
  return [...totals]
    .map(([currencyCode, amount]) =>
      money({ amount: amount.toFixed(2), currencyCode }),
    )
    .join(" · ");
};

function PaymentManagement() {
  const orders = useCartStore((state) => state.orders);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All statuses");
  const [selected, setSelected] = useState<Order | null>(null);
  const [refunds, setRefunds] = useState<RefundState>({});
  useEffect(() => {
    Promise.all([fetchAdminOrders(), fetchAdminPayments()]).then(([serverOrders, payments]) => {
      useCartStore.setState({ orders: serverOrders.map(toStoreOrder) });
      setRefunds(Object.fromEntries(payments.filter((p) => p.status === "Refund requested").map((p) => [p.orderId, "Requested"])) as RefundState);
    }).catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Could not load payments."));
  }, []);
  const getStatus = useCallback(
    (order: Order) =>
      refunds[order.id] ??
      (order.paymentStatus === "Verified"
        ? "Paid"
        : order.paymentMethod === "COD"
          ? "Due on delivery"
          : "Pending"),
    [refunds],
  );
  const visible = useMemo(
    () =>
      orders.filter((order) => {
        const text =
          `${order.id} ${transactionRef(order)} ${order.customerName ?? "Guest customer"} ${order.customerEmail ?? ""}`.toLowerCase();
        return (
          text.includes(query.trim().toLowerCase()) &&
          (filter === "All statuses" || getStatus(order) === filter)
        );
      }),
    [orders, query, filter, getStatus],
  );
  const paidCount = orders.filter((order) => getStatus(order) === "Paid").length;
  const pendingCount = orders.filter((order) => getStatus(order) === "Pending").length;
  const refundCount = Object.values(refunds).filter((status) => status === "Requested").length;
  const paidOrders = orders.filter((order) => getStatus(order) === "Paid");
  const requestRefund = async (order: Order) => {
    try {
      await requestAdminRefund(order.id);
      setRefunds((current) => ({ ...current, [order.id]: "Requested" }));
    } catch (error) { setLoadError(error instanceof Error ? error.message : "Could not record refund request."); }
  };
  const verifyPayment = async (order: Order) => {
    try {
      await verifyAdminPayment(order.id);
      useCartStore.setState((state) => ({ orders: state.orders.map((item) => item.id === order.id ? { ...item, paymentStatus: "Verified" } : item) }));
      setSelected((current) => current?.id === order.id ? { ...current, paymentStatus: "Verified" } : current);
    } catch (error) { setLoadError(error instanceof Error ? error.message : "Could not verify payment."); }
  };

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
            Workspace <span className="admin-crumb">/ Payments</span>
          </span>
          <Link to="/" className="admin-store-link">
            View storefront <ArrowUpRight size={14} />
          </Link>
        </header>
        <div className="admin-content product-admin-content payment-admin-content">
          <div className="admin-heading-row">
            <div>
              <p className="admin-eyebrow">STORE OPERATIONS</p>
              <h1>Payments</h1>
              <p className="admin-subtitle">Review payment status, methods, and refund requests stored by the server.</p>
            </div>
            <span className="order-count-pill">{orders.length} transactions</span>
          </div>
          {loadError && <p className="product-form-error" role="alert">{loadError}</p>}
          <div className="product-summary payment-summary">
            <div>
              <span>Total volume</span>
              <strong>{formatVolume(orders)}</strong>
            </div>
            <div>
              <span>Paid volume</span>
              <strong>{formatVolume(paidOrders)}</strong>
            </div>
            <div>
              <span>Payments received</span>
              <strong>{paidCount}</strong>
            </div>
            <div>
              <span>Awaiting review</span>
              <strong>{pendingCount}</strong>
            </div>
            <div>
              <span>Refund requests</span>
              <strong>{refundCount}</strong>
            </div>
          </div>
          <div className="payment-demo-note">
            <CreditCard size={16} />
            <span>
              <strong>Database payment records</strong> — online checkout is not connected to a
              payment provider. No card details are collected or stored. Verify payments and process
              refunds with your provider before updating records.
            </span>
          </div>
          <section className="product-panel order-panel">
            <div className="product-toolbar">
              <label className="product-search">
                <Search size={16} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search order, customer, or reference…"
                  aria-label="Search payments"
                />
                {query && (
                  <button onClick={() => setQuery("")} aria-label="Clear search">
                    <X size={15} />
                  </button>
                )}
              </label>
              <div className="product-filters">
                <select
                  aria-label="Filter by payment status"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                >
                  <option>All statuses</option>
                  {["Paid", "Pending", "Due on delivery", "Requested"].map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="product-table-wrap">
              <table className="product-table order-table payment-table">
                <thead>
                  <tr>
                    <th>TRANSACTION</th>
                    <th>ORDER / CUSTOMER</th>
                    <th>METHOD</th>
                    <th>REFERENCE</th>
                    <th>AMOUNT</th>
                    <th>STATUS</th>
                    <th>DATE</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((order) => {
                    const status = getStatus(order);
                    return (
                      <tr key={order.id}>
                        <td>
                          <strong>{transactionRef(order)}</strong>
                          <span className="order-subtext">
                            {order.paymentMethod === "Online"
                              ? "Online checkout"
                              : "Cash collection"}
                          </span>
                        </td>
                        <td>
                          <button className="order-id-link" onClick={() => setSelected(order)}>
                            {order.id}
                          </button>
                          <span className="order-subtext">
                            {order.customerName || "Guest customer"}
                          </span>
                        </td>
                        <td>
                          {order.paymentMethod === "Online" ? "Online payment" : "Cash on delivery"}
                        </td>
                        <td>
                          <code>{transactionRef(order)}</code>
                        </td>
                        <td>
                          <strong>{money(order.total)}</strong>
                        </td>
                        <td>
                          <span
                            className={`payment-status ${status.toLowerCase().replaceAll(" ", "-")}`}
                          >
                            <i />
                            {status}
                          </span>
                        </td>
                        <td>{dateLabel(order.createdAt)}</td>
                        <td>
                          <button className="order-view-button" onClick={() => setSelected(order)}>
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {!visible.length && (
                    <tr>
                      <td colSpan={8}>
                        <div className="product-empty">
                          <CreditCard size={24} />
                          <strong>
                            {orders.length ? "No matching payments" : "No transactions yet"}
                          </strong>
                          <span>
                            {orders.length
                              ? "Try another search or status filter."
                              : "Payments for orders placed in this browser will appear here."}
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
                Showing <strong>{visible.length}</strong> of <strong>{orders.length}</strong>{" "}
                transactions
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
            className="product-modal payment-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-detail-title"
          >
            <header>
              <div>
                <p className="admin-eyebrow">PAYMENT DETAILS</p>
                <h2 id="payment-detail-title">{transactionRef(selected)}</h2>
                <span className="order-subtext">
                  {selected.id} · {dateLabel(selected.createdAt)}
                </span>
              </div>
              <button
                className="product-modal-close"
                onClick={() => setSelected(null)}
                aria-label="Close payment details"
              >
                <X size={18} />
              </button>
            </header>
            <div className="order-detail-body">
              <section className="order-detail-block">
                <h3>
                  <CreditCard size={15} /> Transaction
                </h3>
                <div>
                  <span>Amount</span>
                  <strong>{money(selected.total)}</strong>
                </div>
                <div>
                  <span>Payment method</span>
                  <strong>
                    {selected.paymentMethod === "Online" ? "Online payment" : "Cash on delivery"}
                  </strong>
                </div>
                <div>
                  <span>Transaction reference</span>
                  <strong>{transactionRef(selected)}</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>{getStatus(selected)}</strong>
                </div>
                <div>
                  <span>Provider</span>
                  <strong>Not connected</strong>
                </div>
              </section>
              <div className="payment-refund-note">
                <RotateCcw size={15} />
                <span>
                  Refunds must be processed in your payment provider dashboard. This records the
                  refund request in the database.
                </span>
              </div>
            </div>
            <footer className="order-detail-footer">
              <button className="order-view-button" onClick={() => setSelected(null)}>
                Close
              </button>
              {getStatus(selected) === "Paid" && (
                <button className="payment-refund-button" onClick={() => void requestRefund(selected)}>
                  Record refund request
                </button>
              )}
              {selected.paymentMethod === "Online" && selected.paymentStatus !== "Verified" && (
                <button className="order-close-button" onClick={() => void verifyPayment(selected)}>
                  Mark payment verified
                </button>
              )}
              {getStatus(selected) === "Requested" && (
                <span className="payment-requested-label">Refund requested</span>
              )}
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
