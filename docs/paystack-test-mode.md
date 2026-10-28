# Paystack test checkout

Production configuration in Vercel:

- `PAYSTACK_SECRET_KEY`: Paystack test secret key (`sk_test_...`). Never commit or expose this value in frontend code.
- `STORE_PUBLIC_URL`: `https://voixperfumes.vercel.app`

Redeploy after adding/changing environment variables. Live Paystack keys are deliberately rejected. The current checkout uses Paystack instead of the previously staged Flutterwave integration.

In the Paystack dashboard's test settings, configure:

- Webhook: `https://voixperfumes.vercel.app/api/paystack/webhook`
- Callback (also supplied during initialization): `https://voixperfumes.vercel.app/payment-return`

Use an active product with stock and a checkout address whose shipping charge is known. Checkout creates an order request and redirects to Paystack only once the test key is configured. Use Paystack's documented test payment details, not real card details.

Amounts are computed from the stored order in GHS subunits. Callback and signed webhook both verify the transaction through Paystack and check test domain, successful status, exact amount, currency and order reference. Neither creates real revenue, marks the order paid, reserves stock, nor triggers fulfillment. The order request remains in the admin as Unpaid; cancel the test request after testing. Payment completion is displayed on the return page.

Without the test key, the existing unpaid order-request flow remains available. Unknown delivery charges must be confirmed before payment testing.

Documentation:
- https://paystack.com/docs/payments/accept-payments/
- https://paystack.com/docs/payments/test-payments/
- https://paystack.com/docs/payments/webhooks/
