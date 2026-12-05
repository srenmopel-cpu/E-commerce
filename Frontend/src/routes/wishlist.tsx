import { createFileRoute } from "@tanstack/react-router";
import { products } from "@/lib/products";
import { pageHead } from "@/lib/metadata";
import { useCartStore } from "@/stores/cart";
import { ProductGrid } from "@/components/store/catalog";
export const Route = createFileRoute("/wishlist")({
  head: () =>
    pageHead("Your wishlist", "Keep the pieces you love in your personal FORME wishlist."),
  component: Wishlist,
});
function Wishlist() {
  const wishes = useCartStore((s) => s.wishlist);
  return (
    <main className="page-container">
      <p className="eyebrow">SAVED FOR LATER</p>
      <h1>A few favorites.</h1>
      <p className="page-intro">The pieces that caught your eye.</p>
      <ProductGrid products={products.filter((p) => wishes.includes(p.id))} />
    </main>
  );
}
