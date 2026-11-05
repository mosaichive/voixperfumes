# Uber Direct delivery

VOIX includes a server-only Uber Direct integration scaffold. It is intentionally disabled until the VOIX Uber account has confirmed API access and supported delivery locations.

Required Vercel Production variables (never expose these as `VITE_` variables):

- `UBER_DIRECT_ENABLED=false`
- `UBER_DIRECT_ENVIRONMENT=sandbox`
- `UBER_DIRECT_CLIENT_ID`
- `UBER_DIRECT_CLIENT_SECRET`
- `UBER_DIRECT_CUSTOMER_ID`

The implementation follows Uber Direct's client-credentials OAuth flow and `eats.deliveries` scope. Tokens are cached until shortly before expiry. Quotes are treated as expired unless their server-provided `expires_at` is still valid, and delivery creation uses the VOIX order reference as an idempotency key.

No courier booking is made by checkout while the feature flag is disabled. Paystack verification remains the gate before any future delivery creation. The Supabase migration adds nullable delivery metadata and a service-only event table; applying it requires a Supabase account with migration/SQL permissions.
