# Testimony management
- [x] Add persistent, Super Admin-only testimony editing, addition and deletion.
- [x] Connect the homepage testimony section to saved content.
- [ ] Verify Super Admin testimony editing end-to-end (blocked: content storage unavailable in preview and no verified administrator session).
# Uber Direct delivery
- [x] Add protected Uber connection controls and delivery tracking views.
- [x] Add a signature-checked Uber webhook endpoint and delivery safety tests.
- [x] Add checkout delivery selection and protected quote action with address-change/expiry handling; block Uber orders until activation.
- [ ] Enable real checkout quotes and dispatch (blocked: target order storage absent in preview; Vercel environment and provider quote/idempotency contract unverified; no live payment).
- [ ] Configure provider webhook signing key after deployment and verify real delivery end-to-end.
- [ ] Verify checkout selection with a real cart (blocked: preview stays on loading cart; product/order storage is unavailable).
