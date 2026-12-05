import { Link } from "@tanstack/react-router";
import { ShoppingBag, Heart, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { money, type Product } from "@/lib/products";
import { useCartStore } from "@/stores/cart";
export function EmptyProducts() {
  return (
    <div className="empty-state">
      <ShoppingBag strokeWidth={1} />
      <h3>No products found</h3>
      <p>Something good is on its way.</p>
    </div>
  );
}
export function ProductGrid({ products }: { products: Product[] }) {
  return products.length ? (
    <div className="product-grid">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  ) : (
    <EmptyProducts />
  );
}
export function ProductCard({ product: p }: { product: Product }) {
  const state = useCartStore();
  const v = p.variants.edges[0]?.node;
  const image = p.images.edges[0]?.node;
  const onSale = !!v?.compareAtPrice && Number(v.compareAtPrice.amount) > Number(v.price.amount);
  return (
    <article className="product-card">
      <div className="product-image">
        <Link to="/product/$handle" params={{ handle: p.handle }}>
          {image ? (
            <img src={image.url} alt={image.altText ?? p.title} loading="lazy" />
          ) : (
            <ShoppingBag />
          )}
        </Link>
        <Button
          size="icon"
          variant="ghost"
          className="wish-button"
          aria-label={`Save ${p.title}`}
          onClick={() => state.toggleWish(p.id)}
        >
          <Heart fill={state.wishlist.includes(p.id) ? "currentColor" : "none"} />
        </Button>
        {p.tags.includes("new") && <span className="product-label">NEW</span>}
        {onSale && <span className="product-label sale-label">SALE</span>}
      </div>
      <div className="product-meta">
        <Link to="/product/$handle" params={{ handle: p.handle }}>
          <h3>{p.title}</h3>
        </Link>
        <span className={onSale ? "sale-price" : undefined}>
          {money(onSale && v ? v.price : p.priceRange.minVariantPrice)}
          {onSale && v?.compareAtPrice && <del>{money(v.compareAtPrice)}</del>}
        </span>
      </div>
      <p className="product-type">{p.productType || "The collection"}</p>
      <Button
        variant="outline"
        className="w-full mt-3"
        disabled={!v?.availableForSale || state.isLoading}
        onClick={() => {
          if (v) void state.addItem(p, v, 1);
        }}
      >
        {v?.availableForSale ? "Add to bag" : "Sold out"}
        <ArrowUpRight />
      </Button>
    </article>
  );
}
