# VOIX Super Admin

Routes: `/admin`, `/admin/orders`, and the remaining named admin sections.

Products use the live Supabase catalog and Storage. Sales and visitor metrics start at zero. Orders, customers, reviews, campaigns, discounts, drafts, and activity start empty. Non-product management remains browser-local and is not connected to a transactional backend. Product edits immediately affect the storefront; no payment, email, fulfilment or team invitation is triggered.

## Authentication

Server-only environment variables:
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH`: `salt:hex` using Node scrypt, 64-byte output
- `ADMIN_SESSION_SECRET`: at least 32 random characters

Never add these values to tracked files or `VITE_*` variables. Local development uses ignored `.env.local`; start with `node --env-file=.env.local node_modules/vite/bin/vite.js --host 127.0.0.1`.

Authentication verifies the password on the server and stores an eight-hour encrypted HttpOnly, SameSite=Strict session cookie (Secure in production). Mutations validate origin. Missing configuration fails closed. The basic attempt throttle is per server process; before real customer data, add a persistent identity provider, shared rate limiting, MFA, session revocation and audit storage.

## Live products

Supabase project: `dmipppurqwbijjfwcrkn`. Server-only environment variables:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY` (used by the public read handler, subject to RLS)
- `SUPABASE_SECRET_KEY` (server only; never prefix with `VITE_`)

`lib/products/store.server.ts` authorizes every administrative read and mutation. Public users have SELECT permission only, with RLS restricting results to active, unarchived products. Storage has no public mutation policies. Authorized handlers issue unique, non-overwriting signed upload URLs; uploads bypass the app server's request-body size limit. The bucket limits MIME types and size to 5 MB. Saves verify the storage object's MIME and image signature before inserting/updating a row. Image URLs must belong to this bucket and product/slot. Browser previews use temporary object URLs only; the database stores cloud URLs.

The editor validates details first, uploads both images, then saves a single record. Failed saves attempt cleanup only for unreferenced new objects. Existing/replaced images are retained to avoid breaking in-flight customers and permit recovery; abandoned browser uploads may require periodic manual storage cleanup. Edit conflicts are detected using updated_at. Deletion archives products, retaining records and assets for recovery.

All storefront listings, recommendations, reviews' product selection, and admin product displays query the same catalog. TanStack Query invalidates after saves and refreshes every 30 seconds and on focus. Public reads use no-store. No deployment is required for product edits. Cart/payment processing remains outside this change; the existing storefront Add to Bag behavior is preserved and hidden for stock zero.

## Catalog migration

The migration and `scripts/catalog-seed.json` preserve the 25 collection products, including ranges, tags, badges, ratings, and both images. `node --env-file=.env.local scripts/seed-products.mjs` uploads assets and inserts missing slugs only; reruns do not overwrite live edits. These files are migration inputs, not storefront fallback data.

Previously sold-out products have stock 0. Five existing inventory counts were retained. Other previously available products had no numeric inventory and use 1 as a migration placeholder; review these counts in Products before relying on inventory. The old homepage used conflicting USD sample prices and review counts; collection catalog GHS values are now canonical everywhere.

Schema setup: apply the tracked SQL migration to a new project, then seed it before deploying. Never rerun the schema migration against this already-initialized production project. The remote migration system assigns its own timestamp.

## Verification

Automated coverage includes auth rejection before database access, upload key separation, both image verification, invalid file/URL rejection, optimistic concurrency, archive behavior, category/public filtering, stock validation, missing/broken alternate fallback and replacement readiness. Browser tests cover login, create with both uploads, refresh persistence, replacement, stock-zero display, removal of an alternate, and archive confirmation. Public API checks confirm anonymous writes are denied.

The document shell bypasses the storefront intro only for `/admin` paths. The approved admin and storefront layouts are retained.

## Fresh workspace reset

The admin reset clears the legacy `voix-admin-demo-v1` browser cache on the next admin visit and starts `voix-admin-workspace-v2` empty. Sample revenue, sales, orders, customer records, reviews, marketing, discounts, content, blogs, pages and activity were removed. Supabase products, images, inventory, storefront content and admin credentials are preserved. New local drafts can still be created; resetting local drafts never resets the live catalog.
