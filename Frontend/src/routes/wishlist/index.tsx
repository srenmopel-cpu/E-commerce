import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/products";
import { fetchStoreProducts } from "@/lib/catalog-api";
import { pageHead } from "@/lib/metadata";
import { useCartStore } from "@/stores/cart";
import { ProductGrid } from "@/components/store/product-grid";
export const Route = createFileRoute("/wishlist/")({
  head: () => pageHead("Your wishlist", "Keep the pieces you love in your personal Pel wishlist."),
  component: Wishlist,
});
function Wishlist() {
  const wishes = useCartStore((s) => s.wishlist);
  const [products, setProducts] = useState<Product[]>([]);
  useEffect(() => { fetchStoreProducts().then(setProducts).catch(() => {}); }, []);
  return (
    <main className="page-container">
      <p className="eyebrow">SAVED FOR LATER</p>
      <h1>A few favorites.</h1>
      <p className="page-intro">The pieces that caught your eye.</p>
      <ProductGrid products={products.filter((p) => wishes.includes(p.id))} />
    </main>
  );
}
