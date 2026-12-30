export interface Money {
  amount: string;
  currencyCode: string;
}
export interface Variant {
  id: string;
  title: string;
  price: Money;
  compareAtPrice: Money | null;
  availableForSale: boolean;
  selectedOptions: { name: string; value: string }[];
}
export interface Product {
  id: string;
  handle: string;
  title: string;
  description: string;
  productType: string;
  tags: string[];
  createdAt: string;
  images: { edges: { node: { url: string; altText: string | null } }[] };
  variants: { edges: { node: Variant }[] };
  priceRange: { minVariantPrice: Money };
}

const usd = (amount: number): Money => ({ amount: amount.toFixed(2), currencyCode: "USD" });
const makeProduct = (
  id: string,
  handle: string,
  title: string,
  description: string,
  productType: string,
  price: number,
  imageId: string,
  tags: string[] = [],
): Product => {
  const variant: Variant = {
    id: `demo-${id}-default`,
    title: "Default Title",
    price: usd(price),
    compareAtPrice: null,
    availableForSale: true,
    selectedOptions: [],
  };
  return {
    id: `demo-${id}`,
    handle,
    title,
    description,
    productType,
    tags,
    createdAt: "2026-01-01T00:00:00Z",
    images: {
      edges: [
        {
          node: {
            url: `https://images.unsplash.com/${imageId}?auto=format&fit=crop&w=1200&q=85`,
            altText: title,
          },
        },
      ],
    },
    variants: { edges: [{ node: variant }] },
    priceRange: { minVariantPrice: variant.price },
  };
};

export const products: Product[] = [
  makeProduct(
    "01",
    "arc-lounge-chair",
    "Arc Lounge Chair",
    "A sculptural oak frame meets soft, textured upholstery in a comfortable everyday seat.",
    "Furniture",
    489,
    "photo-1598300056393-4aac492f4344",
    ["demo-project", "new"],
  ),
  makeProduct(
    "02",
    "form-ceramic-vase",
    "Form Ceramic Vase",
    "Hand-finished stoneware with a quiet silhouette, made to hold a single stem or stand on its own.",
    "Decor",
    68,
    "photo-1578500494198-246f612d3b3d",
    ["demo-project"],
  ),
  makeProduct(
    "03",
    "linen-table-light",
    "Linen Table Light",
    "A warm, diffused glow through a natural linen shade with a compact solid wood base.",
    "Lighting",
    145,
    "photo-1507473885765-e6ed057f782c",
    ["demo-project", "new"],
  ),
  makeProduct(
    "04",
    "everyday-side-table",
    "Everyday Side Table",
    "A simple solid wood side table with a softly rounded edge and a practical lower shelf.",
    "Furniture",
    220,
    "photo-1499933374294-4584851497cc",
    ["demo-project"],
  ),
  makeProduct(
    "05",
    "soft-weave-throw",
    "Soft Weave Throw",
    "A lightweight cotton throw with a relaxed weave for quiet evenings and cool mornings.",
    "Textiles",
    92,
    "photo-1600210492486-724fe5c67fb0",
    ["demo-project"],
  ),
  makeProduct(
    "06",
    "studio-wall-mirror",
    "Studio Wall Mirror",
    "A clean, slim-framed mirror that brings light and a sense of space to any room.",
    "Decor",
    175,
    "photo-1618221195710-dd6b41faaea6",
    ["demo-project", "new"],
  ),
  makeProduct(
    "07",
    "calm-dining-chair",
    "Calm Dining Chair",
    "A considered dining chair with a curved back, sturdy legs, and an easy-to-live-with finish.",
    "Furniture",
    265,
    "photo-1503602642458-232111445657",
    ["demo-project"],
  ),
  makeProduct(
    "08",
    "object-tray",
    "Object Tray",
    "A versatile catchall in a tactile finish, sized for an entryway, bedside, or coffee table.",
    "Accessories",
    38,
    "photo-1603006905003-be475563bc59",
    ["demo-project"],
  ),
];

export const productByHandle = (handle: string) =>
  products.find((product) => product.handle === handle) ?? null;
export const money = (value: Money) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: value.currencyCode }).format(
    Number(value.amount),
  );
export function subtotal(items: { price: Money; quantity: number }[]) {
  const cents = items.reduce(
    (sum, item) => sum + Math.round(Number(item.price.amount) * 100) * item.quantity,
    0,
  );
  return cents / 100;
}
