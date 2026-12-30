import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Boxes,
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
  X,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createCategory,
  deleteCategory,
  fetchAdminCategories,
  fetchAdminProducts,
  updateCategory,
} from "@/lib/catalog-api";
import { pageHead } from "@/lib/metadata";
import { AdminLogout } from "@/components/admin/admin-logout";
import { requireAdminSession } from "@/lib/admin-auth";

export const Route = createFileRoute("/admin/categories")({
  beforeLoad: requireAdminSession,
  head: () => pageHead("Categories", "Manage product categories."),
  component: CategoryManagement,
});

type CategoryStatus = "Active" | "Inactive";
type ProductRecord = { category?: string };
type Category = {
  id: string;
  name: string;
  description: string;
  image: string;
  status: CategoryStatus;
  createdAt: string;
};
const PAGE_SIZE = 8;

function CategoryManagement() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Category | null>(null);
  const [modal, setModal] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;
    Promise.all([fetchAdminCategories(), fetchAdminProducts()])
      .then(([rows, items]) => {
        if (alive) {
          setCategories(
            rows.map((row) => ({
              id: String(row.id),
              name: row.name,
              description: row.description ?? "",
              image: "",
              status: row.active ? "Active" : "Inactive",
              createdAt: "",
            })),
          );
          setProducts(items.map((item) => ({ category: item.productType ?? "" })));
        }
      })
      .catch((error: unknown) =>
        setLoadError(error instanceof Error ? error.message : "Could not load categories."),
      );
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return categories
      .filter(
        (category) =>
          !needle ||
          `${category.name} ${category.description} ${category.id}`.toLowerCase().includes(needle),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [categories, query]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const activeCount = categories.filter((category) => category.status === "Active").length;

  async function save(category: Category) {
    try {
      const payload = {
        name: category.name,
        description: category.description,
        active: category.status === "Active",
      };
      const saved = editing
        ? await updateCategory(Number(editing.id), payload)
        : await createCategory(payload);
      const row = { ...category, id: String(saved.id), image: "" };
      setCategories((current) =>
        editing ? current.map((item) => (item.id === editing.id ? row : item)) : [row, ...current],
      );
      setModal(false);
      setNotice(editing ? "Category changes saved." : "Category added.");
      setPage(1);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save category.");
    }
  }

  function remove(category: Category) {
    if (window.confirm(`Delete â€œ${category.name}â€?`)) {
      void deleteCategory(Number(category.id))
        .then(() => {
          setCategories((current) => current.filter((item) => item.id !== category.id));
          setNotice(`${category.name} was deleted.`);
        })
        .catch((error: unknown) =>
          setNotice(error instanceof Error ? error.message : "Could not delete category."),
        );
    }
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
            Workspace <span className="admin-crumb">/ Categories</span>
          </span>
          <Link to="/" className="admin-store-link">
            View storefront <ArrowUpRight size={14} />
          </Link>
        </header>
        <div className="admin-content product-admin-content">
          <div className="admin-heading-row">
            <div>
              <p className="admin-eyebrow">CATALOG MANAGEMENT</p>
              <h1>Categories</h1>
              <p className="admin-subtitle">
                Organize products into clear, easy-to-browse collections.
              </p>
            </div>
            <Button
              className="product-add-button"
              onClick={() => {
                setEditing(null);
                setModal(true);
              }}
            >
              <Plus size={16} /> Add category
            </Button>
          </div>
          <div className="product-summary category-summary">
            <div>
              <span>All categories</span>
              <strong>{categories.length}</strong>
            </div>
            <div>
              <span>Active</span>
              <strong>{activeCount}</strong>
            </div>
            <div>
              <span>Products assigned</span>
              <strong>
                {
                  products.filter((product) =>
                    categories.some((category) => category.name === product.category),
                  ).length
                }
              </strong>
            </div>
          </div>
          <section className="product-panel">
            <div className="product-toolbar category-toolbar">
              <label className="product-search">
                <Search size={16} />
                <Input
                  aria-label="Search categories"
                  placeholder="Search categories..."
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                />
                {query && (
                  <button aria-label="Clear search" onClick={() => setQuery("")}>
                    <X size={14} />
                  </button>
                )}
              </label>
              <span className="category-results">
                {filtered.length} {filtered.length === 1 ? "category" : "categories"}
              </span>
            </div>
            <div className="product-table-wrap">
              <table className="product-table category-table">
                <thead>
                  <tr>
                    <th>CATEGORY</th>
                    <th>DESCRIPTION</th>
                    <th>STATUS</th>
                    <th>PRODUCTS</th>
                    <th>CREATED</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((category) => {
                    const count = products.filter(
                      (product) => product.category === category.name,
                    ).length;
                    return (
                      <tr key={category.id}>
                        <td>
                          <div className="product-cell">
                            <div className="product-thumb">
                              {category.image ? (
                                <img src={category.image} alt="" />
                              ) : (
                                <ImagePlus size={17} />
                              )}
                            </div>
                            <div>
                              <strong>{category.name}</strong>
                              <span>{category.id}</span>
                            </div>
                          </div>
                        </td>
                        <td className="category-description">
                          {category.description || (
                            <span className="category-muted">No description</span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`product-status ${category.status === "Active" ? "active" : "archived"}`}
                          >
                            <i />
                            {category.status}
                          </span>
                        </td>
                        <td>
                          <span className="category-product-count">
                            {count} <small>{count === 1 ? "product" : "products"}</small>
                          </span>
                        </td>
                        <td className="product-date">
                          {new Date(category.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            timeZone: "UTC",
                          })}
                        </td>
                        <td>
                          <div className="product-actions">
                            <button
                              aria-label={`Edit ${category.name}`}
                              onClick={() => {
                                setEditing(category);
                                setModal(true);
                              }}
                            >
                              <MoreHorizontal size={17} />
                            </button>
                            <button
                              aria-label={`Delete ${category.name}`}
                              onClick={() => remove(category)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!visible.length && (
                    <tr>
                      <td colSpan={6}>
                        <div className="product-empty">
                          <Tags size={24} />
                          <strong>No categories found</strong>
                          <span>Try another search or create a category.</span>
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
                of <strong>{filtered.length}</strong> categories
              </span>
              <div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Previous
                </Button>
                <span>
                  Page {page} of {pages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </section>
          {loadError && (
            <p className="product-form-error" role="alert">
              {loadError}
            </p>
          )}
          <p className="product-storage-note">Categories are loaded from the server database.</p>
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
        <CategoryModal
          key={editing?.id ?? "new"}
          category={editing}
          existingNames={categories
            .filter((item) => item.id !== editing?.id)
            .map((item) => item.name)}
          onClose={() => setModal(false)}
          onSave={save}
        />
      )}
    </main>
  );
}

function CategoryModal({
  category,
  existingNames,
  onClose,
  onSave,
}: {
  category: Category | null;
  existingNames: string[];
  onClose: () => void;
  onSave: (category: Category) => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [status, setStatus] = useState<CategoryStatus>(category?.status ?? "Active");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      existingNames.some(
        (existingName) => existingName.toLocaleLowerCase() === name.trim().toLocaleLowerCase(),
      )
    ) {
      setError("A category with this name already exists.");
      return;
    }
    onSave({
      id: category?.id ?? `CAT-${Date.now().toString().slice(-8)}`,
      name: name.trim(),
      description: description.trim(),
      image: category?.image ?? "",
      status,
      createdAt: category?.createdAt ?? new Date().toISOString(),
    });
  }

  return (
    <div
      className="product-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="product-modal category-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-modal-title"
      >
        <header>
          <div>
            <p className="admin-eyebrow">CATALOG</p>
            <h2 id="category-modal-title">{category ? "Edit category" : "Add category"}</h2>
          </div>
          <button className="product-modal-close" aria-label="Close" onClick={onClose}>
            <X size={18} />
          </button>
        </header>
        <form onSubmit={submit}>
          <div className="product-form-grid">
            <label className="span-two">
              Category name
              <Input
                autoFocus
                required
                maxLength={60}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Furniture"
              />
            </label>
            <label className="span-two">
              Description
              <Textarea
                rows={4}
                maxLength={400}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What products belong in this category?"
              />
            </label>
            <label className="span-two">
              Status
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as CategoryStatus)}
              >
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </label>
          </div>
          {error && (
            <p className="product-form-error" role="alert">
              {error}
            </p>
          )}
          <footer>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button className="product-add-button" type="submit">
              {category ? "Save changes" : "Create category"}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  );
}
