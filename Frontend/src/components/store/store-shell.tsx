import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Search,
  ShoppingBag,
  Heart,
  Menu,
  Leaf,
  ShieldCheck,
  PackageCheck,
  Mail,
  LogOut,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useCartStore } from "@/stores/cart";
import { clearSession, getSession } from "@/lib/session";
import { BagContents } from "./bag-contents";

const API = (import.meta.env["VITE_API_URL"]?.trim() || "http://localhost:8081").replace(/\/+$/, "");

export function StoreHeader() {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [term, setTerm] = useState("");
  const [session, setSession] = useState<{ name?: string; email?: string } | null>(null);
  const navigate = useNavigate();
  const s = useCartStore();
  useEffect(() => {
    const syncSession = () => {
      setSession(getSession("customer"));
    };
    syncSession();
    window.addEventListener("storage", syncSession);
    window.addEventListener("forme-session-change", syncSession);
    return () => {
      window.removeEventListener("storage", syncSession);
      window.removeEventListener("forme-session-change", syncSession);
    };
  }, []);

  async function signOut() {
    const customerSession = getSession("customer");
    if (customerSession) {
      try {
        await fetch(`${API}/api/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${customerSession.token}` },
        });
      } catch {
        /* Clear the local session even if the API is unavailable. */
      }
    }
    clearSession("customer");
    window.dispatchEvent(new Event("forme-session-change"));
    setMenu(false);
    await navigate({ to: "/" });
  }
  return (
    <>
      <div className="announcement">
        <span>Thoughtfully chosen. Made for everyday.</span>
        <Link to="/shop" search={{}}>
          Discover the collection
          <ArrowUpRight size={12} />
        </Link>
      </div>
      <header className="store-header">
        <Button
          className="mobile-menu"
          size="icon"
          variant="ghost"
          aria-label="Open menu"
          onClick={() => setMenu(!menu)}
        >
          <Menu />
        </Button>
        <Link to="/" className="wordmark">
          CUMT<span>Â®</span>
        </Link>
        <nav className={menu ? "main-nav is-open" : "main-nav"}>
          <Link to="/shop" search={{}} onClick={() => setMenu(false)}>
            Shop
          </Link>
          <Link to="/" hash="categories" onClick={() => setMenu(false)}>
            Categories
          </Link>
          <Link to="/shop" search={{ collection: "sale" }} onClick={() => setMenu(false)}>
            Deals <span className="nav-dot" />
          </Link>
          <Link to="/orders" onClick={() => setMenu(false)}>
            Order History
          </Link>
          <Link to="/" hash="about" onClick={() => setMenu(false)}>
            About
          </Link>
          <Link to="/" hash="contact" onClick={() => setMenu(false)}>
            Contact
          </Link>
          {session && (
            <Link to="/account" onClick={() => setMenu(false)}>
              Account
            </Link>
          )}
        </nav>
        <div className="header-actions">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Search products"
            onClick={() => setSearch(!search)}
          >
            <Search />
          </Button>
          <Button asChild variant="ghost" size="icon">
            <Link to="/wishlist" aria-label="Wishlist">
              <Heart />
            </Link>
          </Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" className="bag-trigger" aria-label="Open shopping bag">
                <ShoppingBag />
                <span className="bag-count">{s.items.reduce((n, i) => n + i.quantity, 0)}</span>
              </Button>
            </SheetTrigger>
            <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Your shopping bag</SheetTitle>
                <SheetDescription>Everyday, well considered.</SheetDescription>
              </SheetHeader>
              <BagContents onCheckout={() => setOpen(false)} />
              <Button asChild variant="link" onClick={() => setOpen(false)}>
                <Link to="/cart">View shopping bag</Link>
              </Button>
            </SheetContent>
          </Sheet>
          <Button asChild variant="ghost" size="icon">
            <Link
              to="/account"
              aria-label={session ? "Account" : "Create account or sign in"}
              title={session ? "Account" : "Create account / Sign in"}
            >
              <UserRound />
            </Link>
          </Button>
          {session && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Sign out"
              title="Sign out"
              onClick={signOut}
            >
              <LogOut />
            </Button>
          )}
        </div>
      </header>
      {search && (
        <form
          className="search-bar"
          onSubmit={(e) => {
            e.preventDefault();
            void navigate({ to: "/shop", search: { q: term } });
            setSearch(false);
          }}
        >
          <Search />
          <input
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search the collection"
            aria-label="Search the collection"
          />
          <Button type="submit">
            Search
            <ArrowUpRight />
          </Button>
        </form>
      )}
    </>
  );
}
export function Benefits() {
  return (
    <div className="benefits">
      <div>
        <Leaf />
        <span>
          <strong>A considered collection</strong>
          <small>Quality over quantity, always.</small>
        </span>
      </div>
      <div>
        <PackageCheck />
        <span>
          <strong>Care in every detail</strong>
          <small>From the first look to the last touch.</small>
        </span>
      </div>
      <div>
        <ShieldCheck />
        <span>
          <strong>Secure checkout</strong>
          <small>Shop with peace of mind.</small>
        </span>
      </div>
    </div>
  );
}
export function StoreFooter() {
  return (
    <footer className="store-footer">
      <div className="footer-top">
        <div>
          <Link to="/" className="wordmark">
            Pel<span>Â®</span>
          </Link>
          <p>Good design. Everyday living.</p>
        </div>
        <div>
          <h4>The collection</h4>
          <Link to="/shop" search={{}}>
            Shop all
          </Link>
          <Link to="/shop" search={{ collection: "new" }}>
            New arrivals
          </Link>
          <Link to="/wishlist">Your wishlist</Link>
          <Link to="/orders">Order history</Link>
        </div>
        <div id="contact">
          <h4>A little inspiration</h4>
          <p>
            New collections, thoughtful finds,
            <br />
            and stories worth your time.
          </p>
          <div className="newsletter">
            <Mail />
            <input
              type="email"
              placeholder="Your email address"
              aria-label="Newsletter email"
              disabled
            />
            <Button
              variant="ghost"
              size="icon"
              disabled
              aria-label="Newsletter subscriptions coming soon"
            >
              <ArrowUpRight />
            </Button>
          </div>
          <small>Subscriptions coming soon.</small>
        </div>
      </div>
      <div className="footer-bottom">
        <span>Â© {new Date().getFullYear()} CUMT. All rights reserved.</span>
        <span>Thoughtfully selected, beautifully simple.</span>
      </div>
    </footer>
  );
}
