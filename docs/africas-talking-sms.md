# VOIX transactional SMS

The server sends an order-request acknowledgment after checkout saves an order, and a status SMS when Super Admin changes an order to Processing, Shipped, Completed or Cancelled. For pickup orders, Shipped is described as ready for collection. No marketing messages are sent.

## Sandbox activation

Add `AFRICASTALKING_API_KEY` using the sandbox app's key in Vercel Production, then redeploy. `AFRICASTALKING_MODE` defaults to `sandbox` and the API username is automatically `sandbox`. Register your test order's international phone number in the Africa's Talking simulator. Messages appear there, not on a handset. An optional sandbox sender is configured with `AFRICASTALKING_SENDER_ID`.

## Live activation (not enabled)

Requires all of: `AFRICASTALKING_MODE=live`, `AFRICASTALKING_LIVE_ENABLED=true`, `AFRICASTALKING_USERNAME` (actual application username), a live `AFRICASTALKING_API_KEY`, and an approved `AFRICASTALKING_SENDER_ID`. Confirm country support, sender approval and account credit with Africa's Talking before enabling. Never put keys in browser variables or commit them.

## Behavior and verification

- Ghana local numbers normalize to +233; other numbers must include an international country code.
- The private `store_sms_notifications` table has RLS, no browser grants, and a unique event key. Duplicate checkout submissions or repeated handling of the same order version cannot send twice.
- Provider acceptance is recorded as `accepted`, not handset delivery. Super Admin displays the SMS result and activity records summarize acceptance/failure without phone numbers or message content.
- Failed or uncertain attempts are not automatically retried: a timeout may still have sent the message. Check the provider's log before any manual resend. `sending` can mean an interrupted request requiring review.
- SMS failure never rolls back or fails a saved checkout/order update.
- No delivery-receipt callback is exposed; this feature sends updates about the order's delivery status, rather than claiming handset delivery confirmation.
- Existing orders are not bulk-notified on activation.

References: https://help.africastalking.com/en/articles/1170660-how-do-i-get-started-on-the-africa-s-talking-sandbox and https://developers.africastalking.com/docs/sms/overview

## Database verification

The SMS log has RLS enabled, with anonymous and authenticated access revoked. The no-policy informational advisory is intentional for this server-only table. The advisor also reports an existing, unrelated public `rls_auto_enable` SECURITY DEFINER permission warning; it was not introduced or changed here. Reference: https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable
