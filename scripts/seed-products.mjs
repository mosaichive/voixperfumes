// Run once with: node --env-file=.env.local scripts/seed-products.mjs
// Existing slugs are skipped; reruns never overwrite live edits.
import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY)
  throw new Error("Server Supabase configuration required.");
const db = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const products = JSON.parse(
  await readFile(new URL("./catalog-seed.json", import.meta.url), "utf8"),
);
for (const source of products) {
  const { primary_file, hover_file, ...product } = source;
  const existing = await db.from("products").select("id").eq("slug", product.slug).maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) continue;
  const id = randomUUID();
  const paths = [];
  try {
    for (const [slot, file] of [
      ["primary", primary_file],
      ["hover", hover_file],
    ]) {
      const path = `${id}/${slot}-${randomUUID()}.jpg`;
      const bytes = await readFile(new URL(`../src/assets/${file}`, import.meta.url));
      const uploaded = await db.storage
        .from("product-images")
        .upload(path, bytes, { contentType: "image/jpeg", upsert: false });
      if (uploaded.error) throw uploaded.error;
      paths.push(path);
      product[`${slot}_image_url`] = db.storage
        .from("product-images")
        .getPublicUrl(path).data.publicUrl;
    }
    const saved = await db.from("products").insert({ ...product, id });
    if (saved.error) throw saved.error;
    console.log(`Migrated ${product.name}`);
  } catch (error) {
    // Check for ambiguous network success before deleting any referenced images.
    const saved = await db.from("products").select("id").eq("id", id).maybeSingle();
    if (!saved.error && !saved.data && paths.length)
      await db.storage.from("product-images").remove(paths);
    throw error;
  }
}
console.log("Catalog migration complete.");
