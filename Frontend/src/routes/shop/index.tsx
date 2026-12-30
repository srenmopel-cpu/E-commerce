import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SlidersHorizontal, Search, ArrowLeft, ArrowRight } from "lucide-react";
import type { Product } from "@/lib/products";
import { pageHead } from "@/lib/metadata";
import { ProductGrid } from "@/components/store/product-grid";
import { Button } from "@/components/ui/button";
import { fetchStoreProducts } from "@/lib/catalog-api";
export const Route = createFileRoute("/shop/")({
  validateSearch: (search: Record<string, unknown>): { q?: string; collection?: string } => ({
    ...(typeof search["q"] === "string" ? { q: search["q"] } : {}),
    ...(typeof search["collection"] === "string" ? { collection: search["collection"] } : {}),
  }),
  head: () =>
    pageHead(
      "The collection",
      "Explore thoughtfully selected products and demo projects. Browse by category, price, and your favorites.",
    ),
  component: Shop,
});
function Shop() {
  const [storeProducts, setStoreProducts] = useState<Product[]>([]);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    fetchStoreProducts().then(setStoreProducts).catch((error: unknown) => {
      setLoadError(error instanceof Error ? error.message : "Could not load products.");
    });
  }, []);
  const search = Route.useSearch();
  const [q, setQ] = useState(search.q ?? "");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("popular");
  const [max, setMax] = useState("");
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(false);
  useEffect(() => {
    setQ(search.q ?? "");
    setPage(1);
  }, [search.q]);
  const filteredProducts = storeProducts.filter(
    (p) =>
      (!q ||
        `${p.title} ${p.description} ${p.productType}`.toLowerCase().includes(q.toLowerCase())) &&
      (category === "all" || p.productType === category) &&
      (!max || Number(p.priceRange.minVariantPrice.amount) <= Number(max)) &&
      (search.collection !== "projects" || p.tags.includes("demo-project")) &&
      (search.collection !== "new" || p.tags.includes("new")) &&
      (search.collection !== "sale" ||
        p.variants.edges.some(
          (v) =>
            v.node.compareAtPrice &&
            Number(v.node.compareAtPrice.amount) > Number(v.node.price.amount),
        )),
  );
  if (sort === "low")
    filteredProducts.sort(
      (a, b) =>
        Number(a.priceRange.minVariantPrice.amount) - Number(b.priceRange.minVariantPrice.amount),
    );
  if (sort === "high")
    filteredProducts.sort(
      (a, b) =>
        Number(b.priceRange.minVariantPrice.amount) - Number(a.priceRange.minVariantPrice.amount),
    );
  if (sort === "new") filteredProducts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <main className="page-container">
      <p className="eyebrow">THE CUMT COLLECTION</p>
      <h1>
        {search.collection === "projects"
          ? "Demo projects"
          : search.collection === "new"
            ? "New arrivals"
            : search.collection === "sale"
              ? "The special edit"
              : search.collection === "best"
                ? "Best sellers"
                : "Good things, well chosen."}
      </h1>
      <p className="page-intro">
        {search.collection === "projects"
          ? "Ready-to-buy project concepts, carefully selected. Each project is listed with its details and current price."
          : "Considered pieces. Lasting impressions."}
      </p>
      <div className="shop-toolbar">
        <label className="shop-search">
          <Search size={17} />
          <input
            aria-label="Search products"
            placeholder="Find something you love"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <Button variant="outline" onClick={() => setFilters(!filters)}>
          <SlidersHorizontal />
          Filters
        </Button>
        <select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="popular">Most popular</option>
          <option value="new">Newest first</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </div>
      {filters && (
        <div className="filter-bar">
          <label>
            Category
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All categories</option>
              {[...new Set(storeProducts.map((p) => p.productType).filter(Boolean))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Maximum price
            <input
              type="number"
              min="0"
              aria-label="Maximum price"
              value={max}
              onChange={(e) => {
                setMax(e.target.value);
                setPage(1);
              }}
              placeholder="Any price"
            />
          </label>
          <Button
            variant="ghost"
            onClick={() => {
              setCategory("all");
              setMax("");
              setQ("");
              setPage(1);
            }}
          >
            Reset filters
          </Button>
        </div>
      )}
      {loadError && <p role="alert" className="error-message">{loadError}</p>}
      <p className="result-count">
        {filteredProducts.length} {search.collection === "projects" ? "projects" : "products"}
      </p>
      <ProductGrid products={filteredProducts.slice((page - 1) * 12, page * 12)} />
      {filteredProducts.length > 12 && (
        <div className="pagination">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            <ArrowLeft />
          </Button>
          <span>
            {page} / {Math.ceil(filteredProducts.length / 12)}
          </span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={page >= Math.ceil(filteredProducts.length / 12)}
            onClick={() => setPage(page + 1)}
          >
            <ArrowRight />
          </Button>
        </div>
      )}
    </main>
  );
}
