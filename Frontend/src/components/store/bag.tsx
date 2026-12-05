import { Link } from "@tanstack/react-router";
import { ShoppingBag, Plus, Minus, Trash2, ArrowUpRight, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/stores/cart";
import { money, subtotal } from "@/lib/products";
export function BagContents({
  checkout = false,
  onCheckout,
}: {
  checkout?: boolean;
  onCheckout?: () => void;
}) {
  const s = useCartStore();
  return (
    <>
      {s.error && (
        <p role="alert" className="error-message">
          {s.error}
        </p>
      )}
      {!s.items.length ? (
        <div className="empty-state">
          <ShoppingBag strokeWidth={1} />
          <h3>Your bag is empty</h3>
          <p>Make room for something considered.</p>
          <Button asChild>
            <Link to="/shop" search={{}}>
              Explore the collection
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="bag-items">
            {s.items.map((i) => (
              <div className="bag-item" key={i.lineId}>
                {i.product.images.edges[0]?.node.url && (
                  <img src={i.product.images.edges[0].node.url} alt={i.product.title} />
                )}
                <div className="flex-1">
                  <Link to="/product/$handle" params={{ handle: i.product.handle }}>
                    <h3>{i.product.title}</h3>
                  </Link>
                  <p>{i.variantTitle === "Default Title" ? "" : i.variantTitle}</p>
                  <strong>{money(i.price)}</strong>
                  <div className="quantity">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Decrease ${i.product.title}`}
                      disabled={s.isLoading}
                      onClick={() => void s.updateQuantity(i.lineId, i.quantity - 1)}
                    >
                      <Minus />
                    </Button>
                    <span>{i.quantity}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Increase ${i.product.title}`}
                      disabled={s.isLoading}
                      onClick={() => void s.updateQuantity(i.lineId, i.quantity + 1)}
                    >
                      <Plus />
                    </Button>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${i.product.title}`}
                  disabled={s.isLoading}
                  onClick={() => void s.removeItem(i.lineId)}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </div>
          <div className="bag-summary">
            <div>
              <span>Subtotal</span>
              <strong>
                {money({
                  amount: String(subtotal(s.items)),
                  currencyCode: s.items[0]?.price.currencyCode ?? "USD",
                })}
              </strong>
            </div>
            <p>This demo checkout does not process payments or shipping.</p>
            <div className="total">
              <span>Estimated total</span>
              <strong>
                {money({
                  amount: String(subtotal(s.items)),
                  currencyCode: s.items[0]?.price.currencyCode ?? "USD",
                })}
              </strong>
            </div>
            {checkout ? (
              <Button
                className="w-full"
                size="lg"
                disabled={s.isLoading}
                onClick={() => window.alert("This is a demo store. No payment was taken.")}
              >
                <Lock />Preview demo checkout
                <ArrowUpRight />
              </Button>
            ) : (
              <Button asChild size="lg" className="w-full">
                <Link to="/checkout" onClick={onCheckout}>
                  Checkout
                  <ArrowUpRight />
                </Link>
              </Button>
            )}
          </div>
        </>
      )}
    </>
  );
}
