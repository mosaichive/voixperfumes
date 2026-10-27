# Room Diffusers

The former cosmetics department is now `/room-diffusers`, with Reed Diffusers,
Refills, Diffuser Sets, New Arrivals and Shop All. Old cosmetics URLs redirect.

In Admin → Products choose Room Diffuser or Diffuser Set. Add real product photos,
category, collection, scent family/notes, suggested room, diffusion duration,
materials, how-to-use, safety/care and volume. Details are optional and only render
when supplied. Products use base stock or size variants with separate price, stock,
SKU and images. The existing cart, checkout, reviews and orders are shared.

No real cosmetics were published at conversion time. Existing fragrance and
archived records were preserved. The legacy `cosmetic_details` JSON storage column
is retained for safe database compatibility; the interface exposes diffuser fields.
The hero is generated editorial imagery, not an actual catalog product.

Migration: `20261027083329_room_diffusers_department.sql`, applied to production.
Verification: TypeScript, 46 tests and Vercel production build passed. The rollback
transaction in `supabase/tests/diffusers.sql` verified persisted diffuser fields,
size stock reservation/release and mixed fragrance/diffuser orders. No test products
remain published. Existing Supabase event-trigger advisories remain unchanged;
see the prior cosmetics verification notes for details.
