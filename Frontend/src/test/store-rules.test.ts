import { describe, it, expect } from "vitest";
import { subtotal } from "@/lib/products";
describe("Local cart rules", () => {
  it("calculates subtotal from quantity and price", () => {
    expect(
      subtotal([
        { quantity: 3, price: { amount: "24.50", currencyCode: "USD" } },
        { quantity: 2, price: { amount: "10", currencyCode: "USD" } },
      ]),
    ).toBe(93.5);
  });
});
