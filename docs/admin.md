# VOIX Super Admin

Routes: `/admin`, `/admin/orders`, and the remaining named admin sections.

This is an explicitly labelled demo workspace. Product names/images reuse the storefront assets; orders, customers, analytics and activity are samples. Management edits persist only in this browser's localStorage. No payments, emails, fulfilment, storefront changes or team invitations are triggered.

## Authentication

Server-only environment variables:
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH`: `salt:hex` using Node scrypt, 64-byte output
- `ADMIN_SESSION_SECRET`: at least 32 random characters

Never add these values to tracked files or `VITE_*` variables. Local development uses ignored `.env.local`; start with `node --env-file=.env.local node_modules/vite/bin/vite.js --host 127.0.0.1`.

Authentication verifies the password on the server and stores an eight-hour encrypted HttpOnly, SameSite=Strict session cookie (Secure in production). Mutations validate origin. Missing configuration fails closed. The basic attempt throttle is per server process; before real customer data, add a persistent identity provider, shared rate limiting, MFA, session revocation and audit storage.

## Backend replacement

`components/admin/AdminState.tsx` is the data-provider boundary. Replace its local-storage adapter with authenticated server queries/mutations while keeping the presentation components. Authorize every real backend read/write server-side; hiding a route in the UI is not authorization. Data types and sample seeds are in `components/admin/data.ts`. Analytics currently use labelled sample series; replace them with real date-filtered aggregates. Team & Access deliberately grants no new roles.

Shared storefront components are untouched. The document shell bypasses the storefront intro only for `/admin` paths.
