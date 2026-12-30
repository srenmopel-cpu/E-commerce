import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine,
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
import { pageHead } from "@/lib/metadata";
import { money } from "@/lib/products";
import { products } from "@/lib/products";
import { useCartStore, type Order } from "@/stores/cart";
import { AdminLogout } from "@/components/admin/admin-logout";
import { requireAdminSession } from "@/lib/admin-auth";
import { fetchAdminOrders, toStoreOrder } from "@/lib/catalog-api";

export const Route = createFileRoute("/admin/reports")({
  beforeLoad: requireAdminSession,
  head: () =>
    pageHead(
      "Reports and analytics",
      "Explore sales, revenue, product, customer, and order reports.",
    ),
  component: ReportsAnalytics,
});

type ReportTab = "Sales" | "Revenue" | "Products" | "Customers" | "Orders";
type ReportRow = Record<string, string | number>;
type Period = "Daily" | "Weekly" | "Monthly" | "Yearly";
const tabs: ReportTab[] = ["Sales", "Revenue", "Products", "Customers", "Orders"];
const currency = (amount: number) => money({ amount: amount.toFixed(2), currencyCode: "USD" });
const safe = (value: unknown) => String(value ?? "").replace(/[\r\n]+/g, " ");
const csvValue = (value: unknown) => `"${safe(value).replace(/"/g, '""')}"`;
const xmlValue = (value: unknown) =>
  safe(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
const isoDay = (date: Date) => date.toISOString().slice(0, 10);

function bucketDate(value: string, period: Period) {
  const date = new Date(value);
  if (period === "Daily") return isoDay(date);
  if (period === "Yearly") return String(date.getUTCFullYear());
  if (period === "Monthly")
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return `Week of ${isoDay(monday)}`;
}

function ReportsAnalytics() {
  const orders = useCartStore((state) => state.orders);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    fetchAdminOrders().then((rows) => useCartStore.setState({ orders: rows.map(toStoreOrder) }))
      .catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Could not load report data."));
  }, []);
  const [tab, setTab] = useState<ReportTab>("Sales");
  const [period, setPeriod] = useState<Period>("Monthly");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  const report = useMemo(() => {
    let columns: string[];
    let rows: ReportRow[];
    if (tab === "Sales") {
      columns = ["Period", "Orders", "Gross sales", "Paid revenue", "Average order value"];
      const grouped = new Map<string, Order[]>();
      for (const order of orders) {
        const key = bucketDate(order.createdAt, period);
        grouped.set(key, [...(grouped.get(key) ?? []), order]);
      }
      rows = [...grouped.entries()]
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([key, bucket]) => {
          const gross = bucket.reduce((sum, order) => sum + Number(order.total.amount), 0);
          const paid = bucket
            .filter((order) => order.paymentStatus === "Verified")
            .reduce((sum, order) => sum + Number(order.total.amount), 0);
          return {
            Period: key,
            Orders: bucket.length,
            "Gross sales": currency(gross),
            "Paid revenue": currency(paid),
            "Average order value": currency(gross / bucket.length),
          };
        });
    } else if (tab === "Revenue") {
      columns = ["Payment method", "Payment status", "Orders", "Gross amount", "Collected amount"];
      const methods = ["Online", "COD"] as const;
      rows = methods.flatMap((method) => {
        const methodOrders = orders.filter((order) => order.paymentMethod === method);
        const statuses = [...new Set(methodOrders.map((order) => order.paymentStatus))];
        return statuses.map((status) => {
          const group = methodOrders.filter((order) => order.paymentStatus === status);
          const gross = group.reduce((sum, order) => sum + Number(order.total.amount), 0);
          const collected = status === "Verified" ? gross : 0;
          return {
            "Payment method": method === "COD" ? "Cash on delivery" : "Online",
            "Payment status": status,
            Orders: group.length,
            "Gross amount": currency(gross),
            "Collected amount": currency(collected),
          };
        });
      });
    } else if (tab === "Products") {
      columns = ["Product", "Category", "Units sold", "Order lines", "Sales"];
      const grouped = new Map<
        string,
        { category: string; units: number; lines: number; amount: number }
      >();
      for (const order of orders)
        for (const item of order.items) {
          const current = grouped.get(item.product.title) ?? {
            category: item.product.productType,
            units: 0,
            lines: 0,
            amount: 0,
          };
          current.units += item.quantity;
          current.lines += 1;
          current.amount += Number(item.price.amount) * item.quantity;
          grouped.set(item.product.title, current);
        }
      rows = [...grouped.entries()]
        .sort(([, a], [, b]) => b.amount - a.amount)
        .map(([name, value]) => ({
          Product: name,
          Category: value.category,
          "Units sold": value.units,
          "Order lines": value.lines,
          Sales: currency(value.amount),
        }));
    } else if (tab === "Customers") {
      columns = ["Customer", "Email", "Orders", "Lifetime spend", "Most recent order"];
      const grouped = new Map<string, Order[]>();
      for (const order of orders) {
        const key = (order.customerEmail || order.customerName || `Guest ${order.id}`)
          .trim()
          .toLowerCase();
        grouped.set(key, [...(grouped.get(key) ?? []), order]);
      }
      rows = [...grouped.values()]
        .map((bucket) => {
          const latest = bucket.reduce((a, b) => (a.createdAt > b.createdAt ? a : b));
          return {
            Customer: latest.customerName || "Guest customer",
            Email: latest.customerEmail || "â€”",
            Orders: bucket.length,
            "Lifetime spend": currency(
              bucket.reduce((sum, order) => sum + Number(order.total.amount), 0),
            ),
            "Most recent order": isoDay(new Date(latest.createdAt)),
          };
        })
        .sort((a, b) => Number(b.Orders) - Number(a.Orders));
    } else {
      columns = [
        "Order",
        "Date",
        "Customer",
        "Order status",
        "Payment method",
        "Payment status",
        "Total",
      ];
      rows = [...orders]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((order) => ({
          Order: order.id,
          Date: isoDay(new Date(order.createdAt)),
          Customer: order.customerName || "Guest customer",
          "Order status": order.status,
          "Payment method": order.paymentMethod === "COD" ? "Cash on delivery" : "Online",
          "Payment status": order.paymentStatus,
          Total: currency(Number(order.total.amount)),
        }));
    }
    const filtered = rows.filter((row) =>
      Object.values(row).join(" ").toLowerCase().includes(query.trim().toLowerCase()),
    );
    return { columns, rows: filtered };
  }, [orders, tab, period, query]);

  const totalRevenue = orders.reduce((sum, order) => sum + Number(order.total.amount), 0);
  const collected = orders
    .filter((order) => order.paymentStatus === "Verified")
    .reduce((sum, order) => sum + Number(order.total.amount), 0);
  const productsSold = orders.reduce(
    (sum, order) => sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0,
  );
  const customerCount = new Set(
    orders.map((order) =>
      (order.customerEmail || order.customerName || `guest-${order.id}`).toLowerCase(),
    ),
  ).size;

  const download = (format: "csv" | "xls") => {
    const matrix = [
      report.columns,
      ...report.rows.map((row) => report.columns.map((column) => row[column] ?? "")),
    ];
    const isExcel = format === "xls";
    const content = isExcel
      ? `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="${tab}"><Table>${matrix.map((line, rowIndex) => `<Row>${line.map((value) => `<Cell><Data ss:Type="${rowIndex > 0 && typeof value === "number" ? "Number" : "String"}">${xmlValue(value)}</Data></Cell>`).join("")}</Row>`).join("")}</Table></Worksheet></Workbook>`
      : matrix.map((line) => line.map(csvValue).join(",")).join("\r\n");
    const blob = new Blob([content], {
      type: isExcel ? "application/vnd.ms-excel;charset=utf-8" : "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `forme-${tab.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.${format}`;
    anchor.click();
    URL.revokeObjectURL(url);
    setNotice(`${tab} report exported as ${isExcel ? "Excel" : "CSV"}.`);
    window.setTimeout(() => setNotice(""), 2600);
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
            Workspace <span className="admin-crumb">/ Reports</span>
          </span>
          <Link to="/" className="admin-store-link">
            View storefront <ArrowUpRight size={14} />
          </Link>
        </header>
        <div className="admin-content product-admin-content reports-admin-content">
          {loadError && <p className="product-form-error" role="alert">{loadError}</p>}
          <div className="admin-heading-row">
            <div>
              <p className="admin-eyebrow">STORE INSIGHTS</p>
              <h1>Reports &amp; analytics</h1>
              <p className="admin-subtitle">
                Understand sales, customers, products, and order activity.
              </p>
            </div>
            <span className="order-count-pill">{orders.length} orders analyzed</span>
          </div>
          <div className="product-summary reports-summary">
            <div>
              <span>Gross revenue</span>
              <strong>{currency(totalRevenue)}</strong>
            </div>
            <div>
              <span>Collected revenue</span>
              <strong>{currency(collected)}</strong>
            </div>
            <div>
              <span>Products sold</span>
              <strong>{productsSold}</strong>
            </div>
            <div>
              <span>Customers</span>
              <strong>{customerCount}</strong>
            </div>
          </div>
          <div className="reports-data-note">
            Reports are based on orders saved in the database. Revenue totals are shown in USD;
            collected revenue counts orders marked as verified.
          </div>
          <div className="reports-toolbar">
            <div className="reports-tabs" role="tablist" aria-label="Report type">
              {tabs.map((item) => (
                <button
                  key={item}
                  role="tab"
                  aria-selected={tab === item}
                  className={tab === item ? "active" : ""}
                  onClick={() => setTab(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="reports-actions">
              <label className="product-search">
                <Search size={16} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search reportâ€¦"
                  aria-label="Search report"
                />
              </label>
              <button className="reports-export" onClick={() => download("csv")}>
                <ArrowDownToLine size={14} /> CSV
              </button>
              <button className="reports-export primary" onClick={() => download("xls")}>
                <ArrowDownToLine size={14} /> Excel
              </button>
            </div>
          </div>
          {tab === "Sales" && (
            <div className="reports-period-row">
              <span>Sales breakdown</span>
              <label htmlFor="sales-period">Group by</label>
              <select
                id="sales-period"
                value={period}
                onChange={(event) => setPeriod(event.target.value as Period)}
              >
                {["Daily", "Weekly", "Monthly", "Yearly"].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </div>
          )}
          <section className="product-panel reports-panel">
            <div className="product-table-wrap">
              <table className="product-table reports-table">
                <thead>
                  <tr>
                    {report.columns.map((column) => (
                      <th key={column}>{column.toUpperCase()}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row, index) => (
                    <tr key={`${tab}-${index}`}>
                      {report.columns.map((column) => (
                        <td key={column}>{row[column]}</td>
                      ))}
                    </tr>
                  ))}
                  {!report.rows.length && (
                    <tr>
                      <td colSpan={report.columns.length}>
                        <div className="product-empty">
                          <ChartNoAxesCombined size={24} />
                          <strong>
                            {orders.length ? "No matching rows" : "No order data yet"}
                          </strong>
                          <span>
                            {orders.length
                              ? "Try another search."
                              : "Orders placed in this browser will appear in reports."}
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
                Showing <strong>{report.rows.length}</strong> report rows
              </span>
              <span>Source: database order history</span>
            </div>
          </section>
          <p className="reports-catalog-note">
            Product catalog contains {products.length} products. Product performance includes
            products with recorded order activity.
          </p>
        </div>
      </section>
      {notice && (
        <div className="inventory-toast" role="status">
          {notice}
          <button onClick={() => setNotice("")} aria-label="Dismiss export notification">
            Ã—
          </button>
        </div>
      )}
    </main>
  );
}
