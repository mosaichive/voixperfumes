> Superseded by the Room Diffusers department on 2026-10-27. See [room-diffusers.md](room-diffusers.md). This document records the previous implementation.

# VOIX Beauty

The cosmetics department uses the existing product, image, variant, review, cart,
checkout and admin systems. No cosmetics catalog fixtures ship with the site.

## Publishing products

In Admin → Products, select Add Product and choose Cosmetics or Beauty Set.
Choose a category and optionally enter a subcategory and collection. Upload real
product images, mark Primary and Hover, and reorder the gallery as needed.
Choose No Variants, Shades, Sizes or Shades + Sizes. Each combination has its own
price, stock, SKU and optional gallery image. Set New Arrival/Featured as needed,
then activate the product. Empty optional details are hidden on the storefront.

All cosmetics are listed at `/cosmetics/all`; category routes, global search and
new-arrival sections update from the same live catalog. Bestsellers use paid,
non-cancelled order quantities rather than sample rankings.

## Compatibility

Migration `20261023233203_cosmetics_department.sql` extends the existing tables.
Existing products default to `fragrance`. The legacy `has_sizes` column means
variant inventory, including shade-only products, so existing inventory and
payment routines continue to reserve the exact variant. Historical orders retain
shade and size snapshots. Beauty sets are ordinary purchasable products, not
component-level bundle inventory.

The editorial hero is AI-generated brand imagery, not a product photograph.
Fragrance pages and the homepage retain their existing layouts.

## Verification

- 46 automated tests, TypeScript checking and production build passed.
- `supabase/tests/cosmetics.sql` exercises actual save/order/inventory functions
  inside a rolled-back transaction. Run only with an administrative connection.
- Browser checks covered desktop landing/dropdown/category empty states and admin
  create/edit, multi-image uploads, primary/hover ordering and persistence.
- The inactive browser QA listing was archived; it was never published.
- Responsive classes reuse existing mobile layouts. The browser viewport override
  did not apply in this session, so a device-size visual check remains advisable.
- Supabase's existing server-only tables intentionally have RLS with no client
  policies. The pre-existing `rls_auto_enable()` event-trigger permission warnings
  remain unchanged; no new cosmetics security advisories were introduced.
  See https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable
