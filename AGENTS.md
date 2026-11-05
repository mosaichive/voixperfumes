<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Homepage testimonies use one versioned `store_entries` content record with a fixed primary key and dedicated server functions; preserve the existing cookie-based Super Admin checks for all management operations to prevent duplicate records and unauthorized changes.
- Uber Direct management uses the existing cookie-authenticated Super Admin functions; its public callback verifies signatures, and dispatch stays explicitly gated until provider and payment validation is complete to avoid accidental live courier bookings.
- Checkout Uber quotes are informational until the existing order transaction validates and persists them atomically; reject Uber submissions server-side rather than charging a standard delivery fee.
