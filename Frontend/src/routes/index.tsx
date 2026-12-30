import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowUpRight, ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Product } from "@/lib/products";
import { pageHead } from "@/lib/metadata";
import { ProductGrid } from "@/components/store/product-grid";
import { Benefits } from "@/components/store/store-shell";
import editorial from "@/assets/editorial.asset.json";
import { fetchStoreProducts } from "@/lib/catalog-api";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      ...pageHead(
        "Everyday, well considered",
        "Discover Pel: a thoughtful collection of beautiful pieces for everyday living.",
      ).meta,
      { property: "og:image", content: editorial.url },
      { name: "twitter:image", content: editorial.url },
    ],
  }),
  component: Home,
});
function Home() {
  const [tab, setTab] = useState("Featured");
  const [storeProducts, setStoreProducts] = useState<Product[]>([]);
  useEffect(() => { fetchStoreProducts().then(setStoreProducts).catch(() => {}); }, []);
  const selected =
    tab === "New arrivals" ? storeProducts.filter((product) => product.tags.includes("new")) : storeProducts;
  const categories = [...new Set(storeProducts.map((p) => p.productType).filter(Boolean))];
  return (
    <main>
      <section className="home-hero">
        <img
          className="hero-photo"
          src={editorial.url}
          alt="Sculptural olive chair and brushed steel table in a sunlit interior"
        />
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="small-line" /> THE ART OF EVERYDAY
          </span>
          <h1>
            Pel
            <span>
              Everyday,
              <br />
              <em>well considered.</em>
            </span>
          </h1>
          <p>
            Less, but better. A thoughtful collection of
            <br className="desktop-break" /> beautiful things for the way you live.
          </p>
          <Button asChild size="lg">
            <Link to="/shop" search={{}}>
              Explore the collection
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
        <div className="hero-note">
          <span>THE CONSIDERED EDIT</span>
          <span>
            Objects with intention. <ArrowUpRight size={14} />
          </span>
        </div>
        <div className="hero-page">
          <span>01</span>
          <span className="hero-page-line" />
          <span>03</span>
        </div>
      </section>
      <Benefits />
      <section className="collection-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">CURATED WITH CARE</p>
            <h2>Your next favorite.</h2>
          </div>
          <Button asChild variant="link">
            <Link to="/shop" search={{}}>
              View all products
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
        <div className="collection-tabs" aria-label="Product collections">
          {["Featured", "New arrivals"].map((t) => (
            <Button
              key={t}
              variant="ghost"
              className={t === tab ? "active" : ""}
              aria-pressed={t === tab}
              onClick={() => setTab(t)}
            >
              {t}
            </Button>
          ))}
          <span>Good design never goes out of style.</span>
        </div>
        <ProductGrid products={selected.slice(0, 4)} />
      </section>
      <section className="editorial-band" id="about">
        <span className="eyebrow">THE Pel PHILOSOPHY</span>
        <h2>
          Not more things.
          <br />
          <em>More meaning.</em>
        </h2>
        <p>
          We believe the things you surround yourself with should
          <br className="desktop-break" /> be as thoughtful as the life youâ€™re building.
        </p>
        <Button asChild variant="outline">
          <Link to="/shop" search={{}}>
            Find your everyday essentials
            <ArrowRight />
          </Link>
        </Button>
        <span className="editorial-mark">f.</span>
      </section>
      <section className="collection-section" id="categories">
        <div className="section-heading">
          <div>
            <p className="eyebrow">FIND YOUR INSPIRATION</p>
            <h2>Shop by category.</h2>
          </div>
          <Plus strokeWidth={1} />
        </div>
        {categories.length ? (
          <div className="category-list">
            {categories.map((c) => (
              <Link to="/shop" search={{ q: c }} key={c}>
                {c}
                <ArrowUpRight />
              </Link>
            ))}
          </div>
        ) : (
          <div className="category-empty">
            <p>The collection is taking shape.</p>
            <Link to="/shop" search={{}}>
              Explore all products
              <ArrowUpRight size={16} />
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
