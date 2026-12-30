import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Heart, Minus, Plus, ArrowUpRight, Check, ShoppingBag } from "lucide-react";
import { money } from "@/lib/products";
import { pageHead } from "@/lib/metadata";
import { useCartStore } from "@/stores/cart";
import { Button } from "@/components/ui/button";
import { fetchStoreProduct } from "@/lib/catalog-api";
export const Route = createFileRoute("/product/$handle/")({
  loader: async ({ params }) => {
    try { return await fetchStoreProduct(params.handle); }
    catch { return null; }
  },
  head: ({ loaderData }) => {
    const image = loaderData?.images.edges[0]?.node.url;
    return {
      meta: [
        ...pageHead(
          loaderData?.title ?? "Product unavailable",
          loaderData?.description ?? "Discover the Pel collection.",
        ).meta,
        ...(image?.startsWith("https://")
          ? [
              { property: "og:image", content: image },
              { name: "twitter:image", content: image },
            ]
          : []),
      ],
    };
  },
  component: ProductPage,
});
function ProductPage() {
  const p = Route.useLoaderData();
  const navigate = useNavigate();
  const [image, setImage] = useState(0);
  const [variant, setVariant] = useState("");
  const [quantity, setQuantity] = useState(1);
  const s = useCartStore();
  if (!p)
    return (
      <main className="page-container empty-state">
        <h1>Product unavailable</h1>
        <Button asChild>
          <Link to="/shop" search={{}}>
            Back to the collection
          </Link>
        </Button>
      </main>
    );
  const v = p.variants.edges.find((e) => e.node.id === variant)?.node ?? p.variants.edges[0]?.node;
  const current = p.images.edges[image]?.node;
  return (
    <main className="page-container">
      <Link to="/shop" search={{}} className="breadcrumb">
        The collection / {p.title}
      </Link>
      <div className="product-detail">
        <div>
          <div className="detail-image">
            {current ? <img src={current.url} alt={current.altText ?? p.title} /> : <ShoppingBag />}
          </div>
          <div className="thumbnails">
            {p.images.edges.map(({ node }, index) => (
              <Button
                key={node.url}
                variant="outline"
                aria-label={`View image ${index + 1}`}
                onClick={() => setImage(index)}
                className={index === image ? "selected" : ""}
              >
                <img src={node.url} alt={node.altText ?? p.title} />
              </Button>
            ))}
          </div>
        </div>
        <section className="detail-info">
          <p className="eyebrow">{p.productType || "THE COLLECTION"}</p>
          <h1>{p.title}</h1>
          <div className="detail-price">
            {v && money(v.price)}
            {v?.compareAtPrice && Number(v.compareAtPrice.amount) > Number(v.price.amount) && (
              <del>{money(v.compareAtPrice)}</del>
            )}
          </div>
          <p>{p.description}</p>
          {p.variants.edges.length > 1 && (
            <label>
              Choose an option
              <select value={v?.id ?? ""} onChange={(e) => setVariant(e.target.value)}>
                {p.variants.edges.map(({ node }) => (
                  <option key={node.id} value={node.id}>
                    {node.title}
                    {!node.availableForSale ? " â€” Sold out" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          <p className="stock">
            {v?.availableForSale ? (
              <>
                <Check size={14} />
                Available
              </>
            ) : (
              "Currently out of stock"
            )}
          </p>
          <div className="detail-actions">
            <div className="quantity">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity(quantity - 1)}
              >
                <Minus />
              </Button>
              <span>{quantity}</span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Increase quantity"
                onClick={() => setQuantity(quantity + 1)}
              >
                <Plus />
              </Button>
            </div>
            <Button
              size="lg"
              disabled={!v?.availableForSale || s.isLoading}
              onClick={async () => {
                if (!v) return;
                await s.addItem(p, v, quantity);
                await navigate({ to: "/shop", search: {} });
              }}
            >
              {s.isLoading ? "Addingâ€¦" : "Add to bag"}
              <ArrowUpRight />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Save to wishlist"
              onClick={() => s.toggleWish(p.id)}
            >
              <Heart fill={s.wishlist.includes(p.id) ? "currentColor" : "none"} />
            </Button>
          </div>
          {s.error && (
            <p role="alert" className="error-message">
              {s.error}
            </p>
          )}
          <div className="review-section">
            <h3>Customer reviews</h3>
            <p>No reviews yet.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
