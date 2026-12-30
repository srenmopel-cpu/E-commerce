## Storefront architecture
- Keep demo catalog data and product types in `src/lib/products.ts`.
- Keep the cart and wishlist in Zustand with hydration deferred until mount to avoid SSR mismatch.
- Treat checkout as a preview only; never collect payment or shipping details in this demo.
- Keep shared store navigation and footer in the root shell and distinct content pages in leaf routes; this preserves direct navigation and page-specific metadata.
- Keep all visual tokens and responsive styles in `src/styles.css`; use the shared Button for storefront actions to preserve consistent controls.
