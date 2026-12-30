import { createFileRoute } from "@tanstack/react-router";
import { BagContents } from "@/components/store/bag-contents";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/cart/")({
  head: () =>
    pageHead(
      "Your shopping bag",
      "Review your selected pieces, update quantities, and checkout securely.",
    ),
  component: Cart,
});
function Cart() {
  return (
    <main className="page-container narrow-page">
      <p className="eyebrow">YOUR SELECTION</p>
      <h1>The shopping bag.</h1>
      <BagContents />
    </main>
  );
}
