import { createFileRoute } from "@tanstack/react-router";
import { BagContents } from "@/components/store/bag";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/checkout")({
  head: () =>
    pageHead(
      "Checkout",
      "Review your order in this demo storefront. No payment is processed.",
    ),
  component: Checkout,
});
function Checkout() {
  return (
    <main className="page-container narrow-page">
      <p className="eyebrow">ONE LAST LOOK</p>
      <h1>Your order.</h1>
      <p className="page-intro">
        This is a demo checkout. It does not collect shipping details or process payments.
      </p>
      <BagContents checkout />
    </main>
  );
}
