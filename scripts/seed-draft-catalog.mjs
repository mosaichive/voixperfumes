// Idempotent pre-launch catalogue seed. Run with:
// node --env-file=.env.local scripts/seed-draft-catalog.mjs
// Entries are intentionally inactive until photography, pricing and stock are approved.
import { createClient } from "@supabase/supabase-js";
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) throw new Error("Server Supabase configuration required.");
const db = createClient(url, key, { auth: { persistSession: false } });
const sections = [
  ["Women", "fragrance", "VOIX Femme"], ["Men", "fragrance", "VOIX Homme"],
  ["Unisex", "fragrance", "VOIX Unisex"], ["Body Care", "body_care", "VOIX Body"],
  ["Reed Diffusers", "room_diffuser", "VOIX Reed"], ["Refills", "room_diffuser", "VOIX Refill"],
  ["Diffuser Sets", "diffuser_set", "VOIX Set"],
];
const rows = sections.flatMap(([category, product_type, prefix]) => Array.from({ length: 20 }, (_, i) => {
  const n = i + 1;
  const slug = `${prefix}-${String(n).padStart(2, "0")}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return { name: `${prefix} ${String(n).padStart(2, "0")}`, slug, category, product_type, tags: [category, "Collections", "Limited Editions", "New"], sku: `${prefix.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase()}-${category.slice(0, 3).toUpperCase()}-${String(n).padStart(2, "0")}` };
}));
const payload = rows.map((r, i) => ({
  ...r, price: 0, max_price: null, stock: 0, active: false,
  primary_image_url: r.product_type === "room_diffuser" ? "/voix-diffuser-living-room.png" : "/voix-diffuser-editorial.jpg",
  hover_image_url: r.product_type === "room_diffuser" ? "/voix-diffuser-living-room-vignette.png" : "/voix-beauty-editorial.jpg",
  badge: "DRAFT — REVIEW REQUIRED", rating: 0, reviews: 0, sort_order: i + 1,
  short_tagline: "Draft catalogue entry awaiting approval",
  description: "Draft VOIX catalogue entry for Super Admin review. Confirm photography, pricing, variants and inventory before publishing.",
  care_instructions: "Review product care instructions before publishing.", has_sizes: false, show_notes: false,
  top_notes: "", heart_notes: "", base_notes: "", subcategory: ["Reed Diffusers", "Refills", "Diffuser Sets"].includes(r.category) ? r.category : "",
  collection: r.category === "Body Care" ? "Body Rituals" : "VOIX Collection", brand: "VOIX", featured: false, new_arrival: true, cosmetic_details: {},
}));
const { error } = await db.from("products").upsert(payload, { onConflict: "slug", ignoreDuplicates: true });
if (error) throw error;
console.log(`Seeded ${payload.length} idempotent draft catalogue records.`);
