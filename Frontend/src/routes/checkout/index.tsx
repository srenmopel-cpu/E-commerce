import { createFileRoute } from "@tanstack/react-router";
import { BagContents } from "@/components/store/bag-contents";
import { pageHead } from "@/lib/metadata";
import { requireCustomerSession } from "@/lib/customer-auth";
export const Route = createFileRoute("/checkout/")({
  beforeLoad: requireCustomerSession,
  head: () =>
    pageHead("Checkout", "Choose a payment method and review your order in this demo storefront."),
  component: Checkout,
});
function Checkout() {
  return (
    <main className="page-container narrow-page">
      <p className="eyebrow">ONE LAST LOOK</p>
      <h1>Your order.</h1>
      <p className="page-intro">
        Choose Cash on Delivery or simulated online payment. This demo does not collect payment
        details or charge you.
      </p>
      <BagContents checkout />
    </main>
  );
}
