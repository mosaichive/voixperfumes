# Uber Direct rollout

Checkout now offers Standard Delivery and Uber Direct Delivery under shipping, alongside the existing Pickup option. The quote action validates the shipping address and uses an origin-checked, rate-limited server function. Changed addresses invalidate quotes, stale responses are ignored, and expired quotes are removed. Uber order submission is disabled in the UI and rejected server-side until quotes can be bound and saved atomically. Do not treat saved credentials or an OAuth test as proof that Ghana quotes or live delivery are available.

## Deployment prerequisites

- Apply the existing commerce and Uber delivery schema to the deployment's actual database before using delivery views. The Lovable Cloud instance currently lacks `store_orders`; the Vercel target database has not been inspected here. Do not overwrite or duplicate an existing production order system.
- Supply the three existing `UBER_DIRECT_*` credentials separately in Vercel. Lovable secrets do not automatically synchronize to Vercel.
- Set `UBER_DIRECT_MODE=sandbox` for testing with an Uber test application. Robo Courier simulations are included only in sandbox delivery requests. The mode switch alone does not turn live credentials into test credentials.
- Deploy `/api/public/uber-webhook` on the actual public site, then configure that URL in Uber and securely save `UBER_DIRECT_WEBHOOK_SECRET` in the same deployment.
- The callback fails closed without a signing key. Its HMAC-SHA256 raw-body/hex implementation requires validation against a real provider test event before activation.

## Still required before activation

- Verify the current DaaS quote response contract, GHS fee units, expiry and delivery-create idempotency semantics directly with Uber.
- Keep `UBER_DIRECT_QUOTES_ENABLED` unset until the quote response mapping (including fee units and duration units) is validated with the merchant's current Uber documentation and an authorized provider response. Without it, checkout displays the required unavailable message and makes no provider request.
- Persist and bind quotes to the customer's current address on the server; validate expiration and authoritative fee in the order transaction. Never trust client fees or quote IDs.
- Connect dispatch only after verified real payment; Paystack test payments intentionally leave orders unpaid and must never book real couriers.
- Keep `UBER_DIRECT_DISPATCH_ENABLED` unset until duplicate retries, expired quotes, payment failures, status event ordering and successful provider delivery are tested end-to-end.
- Configure existing administrator and database environment values in Vercel to enable the Super Admin connection test and order views. No live courier booking was performed during this change.