import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  LayoutDashboard,
  Package,
  Search,
  ShoppingBag,
  Tags,
  Boxes,
  CreditCard,
  ChartNoAxesCombined,
  AlertTriangle,
  CircleX,
  X,
  History,
  Download,
  Users,
} from "lucide-react";
import { pageHead } from "@/lib/metadata";
import { adjustStock, fetchAdminProducts, fetchStockHistory, type ApiProduct, type ApiStockChange } from "@/lib/catalog-api";
import { LOW_STOCK_THRESHOLD, type StockChange } from "@/lib/inventory";
import { AdminLogout } from "@/components/admin/admin-logout";
import { requireAdminSession } from "@/lib/admin-auth";

export const Route = createFileRoute("/admin/inventory")({
  beforeLoad: requireAdminSession,
  head: () =>
    pageHead("Inventory management", "Track stock levels, alerts, and inventory history."),
  component: InventoryManagement,
});

type StockProduct = {
  id: string;
  name: string;
  sku: string;
  category: string;
  stock: number;
  status: string;
  price: number;
};
const fromApi = (p: ApiProduct): StockProduct => ({ id: String(p.id), name: p.title, sku: `PRD-${p.id}`,
  category: p.productType ?? "", stock: p.stock, status: p.active ? "Active" : "Draft", price: p.price });
const fromHistory = (entry: ApiStockChange): StockChange => ({ id: String(entry.id), productId: String(entry.productId),
  productName: entry.productName, sku: entry.sku, previousStock: entry.previousStock, newStock: entry.newStock,
  change: entry.changeAmount, reason: entry.reason, createdAt: entry.createdAt });
const currency = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

function InventoryManagement() {
  const [products, setProducts] = useState<StockProduct[]>([]);
  const [history, setHistory] = useState<StockChange[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All stock levels");
  const [adjusting, setAdjusting] = useState<StockProduct | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("Stock received");
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    Promise.all([fetchAdminProducts(), fetchStockHistory()]).then(([items, entries]) => {
      setProducts(items.map(fromApi)); setHistory(entries.map(fromHistory));
    }).catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Could not load inventory."));
  }, []);

  const low = products.filter(
    (product) => product.stock > 0 && product.stock <= LOW_STOCK_THRESHOLD,
  );
  const out = products.filter((product) => product.stock === 0);
  const totalUnits = products.reduce((sum, product) => sum + product.stock, 0);
  const visible = useMemo(
    () =>
      products
        .filter((product) => {
          const matchesQuery = `${product.name} ${product.sku} ${product.category}`
            .toLowerCase()
            .includes(query.toLowerCase());
          const matchesFilter =
            filter === "All stock levels" ||
            (filter === "Low stock" && product.stock > 0 && product.stock <= LOW_STOCK_THRESHOLD) ||
            (filter === "Out of stock" && product.stock === 0) ||
            (filter === "In stock" && product.stock > LOW_STOCK_THRESHOLD);
          return matchesQuery && matchesFilter;
        })
        .sort((a, b) => a.stock - b.stock),
    [products, query, filter],
  );

  async function saveAdjustment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!adjusting) return;
    const delta = Number(amount);
    if (!Number.isInteger(delta) || delta === 0 || adjusting.stock + delta < 0) return;
    const after = adjusting.stock + delta;
    try {
      const entry = await adjustStock(Number(adjusting.id), adjusting.stock, after, reason);
      setProducts((current) => current.map((product) => product.id === adjusting.id ? { ...product, stock: after } : product));
      setHistory((current) => [fromHistory(entry), ...current]);
      setNotice(`${adjusting.name} stock updated to ${after} units.`); setAdjusting(null); setAmount("");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save stock adjustment."); }
  }

  function exportReport() {
    const lines = [
      ["Product ID", "Product", "SKU", "Category", "Stock", "Stock Value", "Alert"],
      ...products.map((product) => [
        product.id,
        product.name,
        product.sku,
        product.category,
        String(product.stock),
        String(product.stock * product.price),
        product.stock === 0
          ? "Out of stock"
          : product.stock <= LOW_STOCK_THRESHOLD
            ? "Low stock"
            : "In stock",
      ]),
    ];
    const csv = lines
      .map((line) => line.map((field) => `"${field.replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "inventory-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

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
            Workspace <span className="admin-crumb">/ Inventory</span>
          </span>
          <Link to="/" className="admin-store-link">
            View storefront <ArrowUpRight size={14} />
          </Link>
        </header>
        <div className="admin-content product-admin-content">
          <div className="admin-heading-row">
            <div>
              <p className="admin-eyebrow">STOCK CONTROL</p>
              <h1>Inventory</h1>
              <p className="admin-subtitle">
                Monitor availability and record every stock adjustment.
              </p>
            </div>
            <button className="inventory-report-button" onClick={exportReport}>
              <Download size={15} /> Export report
            </button>
          </div>
          {loadError && <p className="product-form-error" role="alert">{loadError}</p>}
          <div className="inventory-metrics">
            <article>
              <span>
                <Boxes size={16} /> Total units
              </span>
              <strong>{totalUnits}</strong>
              <small>Across {products.length} products</small>
            </article>
            <article className={low.length ? "warning" : ""}>
              <span>
                <AlertTriangle size={16} /> Low stock
              </span>
              <strong>{low.length}</strong>
              <small>1â€“{LOW_STOCK_THRESHOLD} units remaining</small>
            </article>
            <article className={out.length ? "critical" : ""}>
              <span>
                <CircleX size={16} /> Out of stock
              </span>
              <strong>{out.length}</strong>
              <small>Needs replenishment</small>
            </article>
          </div>
          {(low.length > 0 || out.length > 0) && (
            <section className="inventory-alerts">
              <div className="inventory-section-heading">
                <div>
                  <h2>Stock alerts</h2>
                  <p>Products that may need replenishing</p>
                </div>
                <span>{low.length + out.length} products</span>
              </div>
              <div className="inventory-alert-list">
                {out.map((product) => (
                  <article className="out-alert" key={product.id}>
                    <CircleX size={16} />
                    <span>
                      <strong>{product.name}</strong>
                      <small>{product.sku} Â· Out of stock</small>
                    </span>
                    <b>0 units</b>
                    <button
                      onClick={() => {
                        setAdjusting(product);
                        setAmount("1");
                      }}
                    >
                      Restock
                    </button>
                  </article>
                ))}
                {low.map((product) => (
                  <article className="low-alert" key={product.id}>
                    <AlertTriangle size={16} />
                    <span>
                      <strong>{product.name}</strong>
                      <small>{product.sku} Â· Low stock</small>
                    </span>
                    <b>{product.stock} units</b>
                    <button
                      onClick={() => {
                        setAdjusting(product);
                        setAmount("5");
                      }}
                    >
                      Restock
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}
          <section className="product-panel inventory-panel">
            <div className="inventory-section-heading">
              <div>
                <h2>Product stock</h2>
                <p>Update on-hand quantities for each product</p>
              </div>
            </div>
            <div className="product-toolbar">
              <label className="product-search">
                <Search size={16} />
                <input
                  aria-label="Search inventory"
                  placeholder="Search product or SKUâ€¦"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {query && (
                  <button onClick={() => setQuery("")} aria-label="Clear search">
                    <X size={15} />
                  </button>
                )}
              </label>
              <div className="product-filters">
                <select
                  aria-label="Filter inventory stock"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                >
                  {["All stock levels", "In stock", "Low stock", "Out of stock"].map((entry) => (
                    <option key={entry}>{entry}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="product-table-wrap">
              <table className="product-table inventory-table">
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>CATEGORY</th>
                    <th>ON HAND</th>
                    <th>STOCK VALUE</th>
                    <th>AVAILABILITY</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {visible.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="product-cell">
                          <span className="product-thumb">
                            <Package size={17} />
                          </span>
                          <span>
                            <strong>{product.name}</strong>
                            <small className="order-subtext">{product.sku}</small>
                          </span>
                        </div>
                      </td>
                      <td>{product.category}</td>
                      <td>
                        <strong
                          className={
                            product.stock === 0
                              ? "inventory-zero"
                              : product.stock <= LOW_STOCK_THRESHOLD
                                ? "stock-alert"
                                : ""
                          }
                        >
                          {product.stock}
                        </strong>{" "}
                        <span className="order-subtext inventory-unit">units</span>
                      </td>
                      <td>{currency(product.stock * product.price)}</td>
                      <td>
                        <span
                          className={`inventory-badge ${product.stock === 0 ? "empty" : product.stock <= LOW_STOCK_THRESHOLD ? "low" : "available"}`}
                        >
                          <i />
                          {product.stock === 0
                            ? "Out of stock"
                            : product.stock <= LOW_STOCK_THRESHOLD
                              ? "Low stock"
                              : "In stock"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="inventory-adjust"
                          onClick={() => {
                            setAdjusting(product);
                            setAmount("");
                          }}
                        >
                          Adjust stock
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!visible.length && (
                    <tr>
                      <td colSpan={6}>
                        <div className="product-empty">
                          <Package size={24} />
                          <strong>No products found</strong>
                          <span>Try another search or stock filter.</span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="product-pagination">
              Showing <strong>{visible.length}</strong> of <strong>{products.length}</strong>{" "}
              products
            </div>
          </section>
          <section className="product-panel inventory-history">
            <div className="inventory-section-heading">
              <div>
                <h2>
                  <History size={16} /> Stock history
                </h2>
                <p>Recent changes to product quantities</p>
              </div>
              <span>{history.length} entries</span>
            </div>
            {history.length ? (
              <div className="product-table-wrap">
                <table className="product-table inventory-table">
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>CHANGE</th>
                      <th>PREVIOUS</th>
                      <th>NEW STOCK</th>
                      <th>REASON</th>
                      <th>DATE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.slice(0, 10).map((entry) => (
                      <tr key={entry.id}>
                        <td>
                          <strong>{entry.productName}</strong>
                          <span className="order-subtext">{entry.sku}</span>
                        </td>
                        <td
                          className={entry.change > 0 ? "inventory-increase" : "inventory-decrease"}
                        >
                          {entry.change > 0 ? `+${entry.change}` : entry.change} units
                        </td>
                        <td>{entry.previousStock}</td>
                        <td>
                          <strong>{entry.newStock}</strong>
                        </td>
                        <td>{entry.reason}</td>
                        <td>
                          {new Date(entry.createdAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="inventory-history-empty">
                <History size={20} />
                <span>Stock adjustments will appear here.</span>
              </div>
            )}
          </section>
        </div>
      </section>
      {adjusting && (
        <div
          className="product-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAdjusting(null);
          }}
        >
          <section
            className="product-modal inventory-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-adjust-title"
          >
            <header>
              <div>
                <p className="admin-eyebrow">STOCK ADJUSTMENT</p>
                <h2 id="inventory-adjust-title">Adjust stock</h2>
                <span className="order-subtext">
                  {adjusting.name} Â· Current stock: {adjusting.stock}
                </span>
              </div>
              <button
                className="product-modal-close"
                aria-label="Close"
                onClick={() => setAdjusting(null)}
              >
                <X size={18} />
              </button>
            </header>
            <form onSubmit={saveAdjustment}>
              <label>
                Quantity change
                <input
                  type="number"
                  step="1"
                  required
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="Use a positive or negative number"
                />
                <small>
                  Enter a positive number to add units or a negative number to remove them.
                </small>
              </label>
              <label>
                Reason
                <select value={reason} onChange={(event) => setReason(event.target.value)}>
                  {[
                    "Stock received",
                    "Manual correction",
                    "Damaged goods",
                    "Return restocked",
                    "Other",
                  ].map((entry) => (
                    <option key={entry}>{entry}</option>
                  ))}
                </select>
              </label>
              {amount && Number.isInteger(Number(amount)) && (
                <p className="inventory-preview">
                  New quantity:{" "}
                  <strong>{Math.max(0, adjusting.stock + Number(amount))} units</strong>
                </p>
              )}
              {amount && adjusting.stock + Number(amount) < 0 && (
                <p className="form-error">Quantity cannot go below zero.</p>
              )}
              <footer>
                <button
                  type="button"
                  className="order-view-button"
                  onClick={() => setAdjusting(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="order-close-button"
                  disabled={!amount || Number(amount) === 0 || adjusting.stock + Number(amount) < 0}
                >
                  Save adjustment
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
      {notice && (
        <div className="inventory-toast" role="status">
          {notice}
          <button onClick={() => setNotice("")} aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      )}
    </main>
  );
}
