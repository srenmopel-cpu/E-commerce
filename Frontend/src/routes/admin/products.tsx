import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  ChevronDown,
  ChevronUp,
  CreditCard,
  ChartNoAxesCombined,
  ImagePlus,
  LayoutDashboard,
  MoreHorizontal,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Tags,
  Trash2,
  Upload,
  X,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createProduct, deleteProduct, fetchAdminProducts, updateProduct, uploadProductImage, type ApiProduct } from "@/lib/catalog-api";
import { pageHead } from "@/lib/metadata";
import { recordStockChange } from "@/lib/inventory";
import { AdminLogout } from "@/components/admin/admin-logout";
import { requireAdminSession } from "@/lib/admin-auth";

export const Route = createFileRoute("/admin/products")({
  beforeLoad: requireAdminSession,
  head: () => pageHead("Products", "Manage your product catalog and stock."),
  component: ProductManagement,
});

type ProductStatus = "Active" | "Draft" | "Archived";
type ManagedProduct = {
  id: string;
  name: string;
  sku: string;
  description: string;
  category: string;
  price: number;
  discountPrice: number | null;
  stock: number;
  images: string[];
  status: ProductStatus;
  createdAt: string;
};
const PAGE_SIZE = 8;
const fromApi = (p: ApiProduct): ManagedProduct => ({ id: String(p.id), name: p.title, sku: p.handle.toUpperCase(), description: p.description ?? "", category: p.productType ?? "", price: p.price, discountPrice: null, stock: p.stock, images: p.imageUrl ? [p.imageUrl] : [], status: p.active ? "Active" : "Draft", createdAt: p.createdAt });
const money = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
const today = () => new Date().toISOString().slice(0, 10);

function ProductManagement() {
  const [items, setItems] = useState<ManagedProduct[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [status, setStatus] = useState("All statuses");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<ManagedProduct | null>(null);
  const [modal, setModal] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let alive = true;
    fetchAdminProducts().then((data) => { if (alive) { setItems(data.map(fromApi)); setHydrated(true); } })
      .catch((error: unknown) => { if (alive) { setLoadError(error instanceof Error ? error.message : "Could not load products."); setHydrated(true); } });
    return () => { alive = false; };
  }, []);

  const categories = useMemo(
    () => [...new Set(items.map((item) => item.category).filter(Boolean))].sort(),
    [items],
  );
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items
      .filter(
        (item) =>
          (!needle ||
            [item.name, item.sku, item.id].some((value) => value.toLowerCase().includes(needle))) &&
          (category === "All categories" || item.category === category) &&
          (status === "All statuses" || item.status === status),
      )
      .sort((a, b) =>
        sort === "name"
          ? a.name.localeCompare(b.name)
          : sort === "price-low"
            ? a.price - b.price
            : sort === "price-high"
              ? b.price - a.price
              : sort === "stock"
                ? a.stock - b.stock
                : b.createdAt.localeCompare(a.createdAt),
      );
  }, [items, query, category, status, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const activeCount = items.filter((item) => item.status === "Active").length;
  const lowStock = items.filter((item) => item.stock <= 5).length;

  function openCreate() {
    setEditing(null);
    setModal(true);
  }
  function openEdit(item: ManagedProduct) {
    setEditing(item);
    setModal(true);
  }
  async function remove(item: ManagedProduct) {
    if (window.confirm(`Delete â€œ${item.name}â€ from your catalog?`)) {
      try {
        await deleteProduct(Number(item.id));
        setItems((current) => current.filter((entry) => entry.id !== item.id));
        setNotice(`${item.name} was deleted.`);
      } catch (error) { setNotice(error instanceof Error ? error.message : "Could not delete product."); }
    }
  }
  async function save(product: ManagedProduct) {
    if (editing && editing.stock !== product.stock) {
      recordStockChange(product, editing.stock, product.stock, "Product details updated");
    }
    const handle = product.name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 130) || `product-${Date.now()}`;
    const imageUrl = product.images[0] ?? "";
    if (imageUrl.startsWith("data:")) throw new Error("Use an image URL. Uploaded files are not stored by the backend yet.");
    const payload = { handle, title: product.name, description: product.description, productType: product.category, price: product.discountPrice ?? product.price, currency: "USD", imageUrl, imageAlt: product.name, stock: product.stock, active: product.status === "Active" };
    const saved = editing ? await updateProduct(Number(editing.id), payload) : await createProduct(payload);
    const mapped = fromApi(saved);
    setItems((current) => editing ? current.map((item) => item.id === editing.id ? mapped : item) : [mapped, ...current]);
    setModal(false);
    setNotice(editing ? "Product changes saved." : "Product added to your catalog.");
    setPage(1);
  }
  function updateStock(item: ManagedProduct, delta: number) {
    const nextStock = Math.max(0, item.stock + delta);
    recordStockChange(item, item.stock, nextStock, "Quick stock adjustment");
    setItems((current) =>
      current.map((entry) => (entry.id === item.id ? { ...entry, stock: nextStock } : entry)),
    );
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
            Workspace <span className="admin-crumb">/ Products</span>
          </span>
          <Link to="/" className="admin-store-link">
            View storefront <ArrowUpRight size={14} />
          </Link>
        </header>
        <div className="admin-content product-admin-content">
          <div className="admin-heading-row">
            <div>
              <p className="admin-eyebrow">CATALOG MANAGEMENT</p>
              <h1>Products</h1>
              <p className="admin-subtitle">
                Keep your catalog organized and inventory up to date.
              </p>
            </div>
            <Button className="product-add-button" onClick={openCreate}>
              <Plus size={16} /> Add product
            </Button>
          </div>
          <div className="product-summary">
            <div>
              <span>All products</span>
              <strong>{items.length}</strong>
            </div>
            <div>
              <span>Active</span>
              <strong>{activeCount}</strong>
            </div>
            <div>
              <span>Low stock</span>
              <strong className={lowStock ? "stock-alert" : ""}>{lowStock}</strong>
            </div>
          </div>
          <section className="product-panel">
            <div className="product-toolbar">
              <label className="product-search">
                <Search size={16} />
                <Input
                  aria-label="Search products"
                  placeholder="Search products or SKU..."
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                />
                {query && (
                  <button aria-label="Clear search" onClick={() => setQuery("")}>
                    <X size={14} />
                  </button>
                )}
              </label>
              <div className="product-filters">
                <select
                  aria-label="Filter by category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setPage(1);
                  }}
                >
                  <option>All categories</option>
                  {categories.map((entry) => (
                    <option key={entry}>{entry}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter by status"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}
                >
                  <option>All statuses</option>
                  {["Active", "Draft", "Archived"].map((entry) => (
                    <option key={entry}>{entry}</option>
                  ))}
                </select>
                <select
                  aria-label="Sort products"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="newest">Newest</option>
                  <option value="name">Name Aâ€“Z</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                  <option value="stock">Stock: low to high</option>
                </select>
              </div>
            </div>
            <div className="product-table-wrap">
              <table className="product-table">
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>SKU</th>
                    <th>STATUS</th>
                    <th>INVENTORY</th>
                    <th>PRICE</th>
                    <th>CREATED</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="product-cell">
                          <div className="product-thumb">
                            {item.images[0] ? (
                              <img src={item.images[0]} alt="" />
                            ) : (
                              <ImagePlus size={17} />
                            )}
                          </div>
                          <div>
                            <strong>{item.name}</strong>
                            <span>
                              {item.category} Â· {item.id}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="product-sku">{item.sku}</td>
                      <td>
                        <span className={`product-status ${item.status.toLowerCase()}`}>
                          <i />
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <div className="inventory-control">
                          <button
                            aria-label={`Decrease stock for ${item.name}`}
                            onClick={() => updateStock(item, -1)}
                            disabled={item.stock === 0}
                          >
                            <ChevronDown size={14} />
                          </button>
                          <span className={item.stock <= 5 ? "stock-alert" : ""}>
                            {item.stock} <small>in stock</small>
                          </span>
                          <button
                            aria-label={`Increase stock for ${item.name}`}
                            onClick={() => updateStock(item, 1)}
                          >
                            <ChevronUp size={14} />
                          </button>
                        </div>
                      </td>
                      <td>
                        <strong>{money(item.discountPrice ?? item.price)}</strong>
                        {item.discountPrice !== null && (
                          <del className="product-old-price">{money(item.price)}</del>
                        )}
                      </td>
                      <td className="product-date">
                        {new Date(item.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          timeZone: "UTC",
                        })}
                      </td>
                      <td>
                        <div className="product-actions">
                          <button aria-label={`Edit ${item.name}`} onClick={() => openEdit(item)}>
                            <MoreHorizontal size={17} />
                          </button>
                          <button aria-label={`Delete ${item.name}`} onClick={() => remove(item)}>
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!visible.length && (
                    <tr>
                      <td colSpan={7}>
                        <div className="product-empty">
                          <Package size={24} />
                          <strong>No products found</strong>
                          <span>Try changing your search or filters.</span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="product-pagination">
              <span>
                Showing{" "}
                <strong>
                  {filtered.length ? (page - 1) * PAGE_SIZE + 1 : 0}â€“
                  {Math.min(page * PAGE_SIZE, filtered.length)}
                </strong>{" "}
                of <strong>{filtered.length}</strong> products
              </span>
              <div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((n) => n - 1)}
                >
                  <ArrowLeft size={14} /> Previous
                </Button>
                <span>
                  Page {page} of {pages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pages}
                  onClick={() => setPage((n) => n + 1)}
                >
                  Next <ArrowRight size={14} />
                </Button>
              </div>
            </div>
          </section>
          {loadError && <p className="product-form-error" role="alert">{loadError}</p>}
          {!hydrated && <p className="product-storage-note">Loading products…</p>}
          <p className="product-storage-note">Products are saved to the store database.</p>
        </div>
      </section>
      {notice && (
        <div className="product-toast" role="status">
          {notice}
          <button aria-label="Dismiss" onClick={() => setNotice("")}>
            <X size={15} />
          </button>
        </div>
      )}
      {modal && (
        <ProductModal
          key={editing?.id ?? "new"}
          product={editing}
          onClose={() => setModal(false)}
          onSave={save}
        />
      )}
    </main>
  );
}

function ProductModal({
  product,
  onClose,
  onSave,
}: {
  product: ManagedProduct | null;
  onClose: () => void;
  onSave: (product: ManagedProduct) => Promise<void>;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [category, setCategory] = useState(product?.category ?? "");
  const [price, setPrice] = useState(product?.price.toString() ?? "");
  const [discount, setDiscount] = useState(product?.discountPrice?.toString() ?? "");
  const [stock, setStock] = useState(product?.stock.toString() ?? "0");
  const [status, setStatus] = useState<ProductStatus>(product?.status ?? "Active");
  const [imageUrl, setImageUrl] = useState(product?.images[0] ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  async function selectImage(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Choose an image file."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Image must be 5 MB or smaller."); return; }
    setUploading(true);
    setError("");
    try {
      const url = await uploadProductImage(file);
      setImageUrl(url);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not upload image.");
    } finally { setUploading(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const numericPrice = Number(price);
    const numericStock = Number(stock);
    const numericDiscount = discount ? Number(discount) : null;
    if (numericDiscount !== null && numericDiscount >= numericPrice) {
      setError("Discount price must be lower than the price.");
      return;
    }
    setSaving(true);
    setError("");
    const value: ManagedProduct = {
      id: product?.id ?? `PRD-${Date.now().toString().slice(-8)}`,
      name: name.trim(),
      sku: sku.trim(),
      description: description.trim(),
      category: category.trim(),
      price: numericPrice,
      discountPrice: numericDiscount,
      stock: numericStock,
      images: imageUrl.trim() ? [imageUrl.trim()] : [],
      status,
      createdAt: product?.createdAt ?? `${today()}T00:00:00Z`,
    };
    try {
      await onSave(value);
    } catch {
      setError("Could not save this product. Check the product details and backend connection.");
      setSaving(false);
    }
  }
  return (
    <div
      className="product-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="product-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
      >
        <header>
          <div>
            <p className="admin-eyebrow">CATALOG</p>
            <h2 id="product-modal-title">{product ? "Edit product" : "Add product"}</h2>
          </div>
          <button className="product-modal-close" aria-label="Close" onClick={onClose}>
            <X size={18} />
          </button>
        </header>
        <form onSubmit={submit}>
          <div className="product-form-grid">
            <label className="span-two">
              Product name
              <Input
                autoFocus
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Arc Lounge Chair"
              />
            </label>
            <label>
              SKU
              <Input
                required
                maxLength={40}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="FORM-001"
              />
            </label>
            <label>
              Category
              <Input
                required
                maxLength={50}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Furniture"
              />
            </label>
            <label className="span-two">
              Description
              <Textarea
                rows={3}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the product..."
              />
            </label>
            <label>
              Price (USD)
              <Input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </label>
            <label>
              Discount price
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                placeholder="Optional"
              />
            </label>
            <label>
              Stock quantity
              <Input
                type="number"
                min="0"
                step="1"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </label>
            <label>
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value as ProductStatus)}>
                <option>Active</option>
                <option>Draft</option>
                <option>Archived</option>
              </select>
            </label>
          </div>
          <div className="product-image-field">
            <div>
              <strong>Product image</strong>
              <span>JPG, PNG, WebP, or GIF · up to 5 MB</span>
            </div>
            <label className="product-upload">
              <Upload size={15} /> {uploading ? "Uploading…" : imageUrl ? "Change image" : "Upload image"}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading} onChange={(event) => { void selectImage(event.target.files?.[0]); event.currentTarget.value = ""; }} />
            </label>
          </div>
          {imageUrl && <div className="product-image-previews"><div><img src={imageUrl} alt="Product preview" /><button type="button" aria-label="Remove product image" onClick={() => setImageUrl("")}><X size={13} /></button></div></div>}
          {error && (
            <p className="product-form-error" role="alert">
              {error}
            </p>
          )}
          <footer>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button className="product-add-button" type="submit" disabled={saving || uploading}>
              {product ? "Save changes" : "Add product"}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  );
}
