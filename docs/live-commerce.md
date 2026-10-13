# Live commerce operations

The storefront and admin share Supabase project `dmipppurqwbijjfwcrkn`. Migration `20261012195816_live_commerce.sql` was applied to this production project through its SQL editor. Do not reapply it there. Apply it once when provisioning a new environment.

## Connected features

- Checkout creates real pending, unpaid order requests using database prices, discount eligibility, inventory checks and idempotency keys.
- Admin manages order status, shipping quotes and manually recorded payment status. Customers and sales metrics derive from real orders; revenue includes paid non-cancelled orders only.
- Reviews enter moderation; approved reviews populate product ratings and storefront review lists.
- Newsletter subscriptions and contact messages persist and appear in Marketing. Campaigns are stored drafts only: no email delivery provider is configured, and no messages are sent automatically. Before enabling campaigns, configure verified sending domains, address verification/double opt-in and unsubscribe handling.
- Discounts apply at checkout. Published notices appear above the footer; published pages and blog posts receive routes and footer links.
- Announcement, footer contact details, WhatsApp number and Ghana shipping fee use saved settings. Existing designed page copy remains in source.
- System logs record database changes. Visitor figures are approximate daily IP-throttled visits, not unique people or a full analytics platform.
- Team access remains the existing single server-configured Super Admin. Adding staff accounts is not implemented.

## Flutterwave activation

Payments are integrated but disabled until these server-only Vercel environment variables exist:

- `FLUTTERWAVE_SECRET_KEY`: activated account's live secret key.
- `FLUTTERWAVE_SECRET_HASH`: a random webhook verification secret also configured in Flutterwave.
- `STORE_PUBLIC_URL`: `https://voixperfumes.vercel.app`.

Configure the v3 Standard webhook URL as `https://voixperfumes.vercel.app/api/flutterwave/webhook` with the matching secret hash, then redeploy. Validate in a test environment using test credentials and provider test transactions before activating production credentials. Card and Ghana mobile-money availability depends on the merchant account.

The server verifies transaction reference, exact amount, currency and successful status with Flutterwave before recording payment. Redirect parameters alone never mark an order paid. Webhooks require `verif-hash`; duplicate verified transactions are idempotent. No real provider transaction has been tested because the merchant account is not yet activated.

Until activation, checkout clearly submits unpaid order requests. Shipping is quoted individually unless a Ghana fee is configured; pickup is free. International shipping remains individually quoted. Orders without a known shipping total cannot start provider payment.

## Inventory and fulfilment

Processing reserves stock atomically. Cancelling or returning to Pending releases the reservation; repeated updates do not decrement twice. A payment link reserves stock first. Failed or abandoned payment attempts must be reviewed and cancelled manually to release inventory; automatic reservation expiry is not implemented. A late payment on a cancelled/refunded order is flagged for manual review.

Admin Paid/Refunded controls record payments handled externally; they do not charge a customer or issue a provider refund. No carrier purchase or automatic fulfilment is performed. Review migrated inventory counts before selling: some older products use an initial placeholder count of one.

## Security and validation

Commerce tables have RLS enabled and deny browser roles direct access. Service-role operations run only on the server, admin writes require the existing authenticated session and matching origin, and public writes are validated and rate-limited. Never expose secret keys through VITE variables.

Validated with unit tests, TypeScript and a production build; browser login/settings save; anonymous database denial; and a rolled-back database integration test covering order idempotency, inventory reservation/release and audit writes. Test orders were rolled back.
