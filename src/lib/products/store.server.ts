import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { setResponseHeader } from "@tanstack/react-start/server";
import { currentAdmin, requireAdminWrite } from "../admin/auth.server";
import {
  imageTypes,
  MAX_IMAGE_BYTES,
  productInput,
  productPricing,
  type LiveProduct,
  type ProductInput,
} from "./model";

export function productDatabase(admin = false) {
  const url = process.env["SUPABASE_URL"];
  const key = process.env[admin ? "SUPABASE_SECRET_KEY" : "SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Product storage is not configured.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
export async function listProducts(admin = false): Promise<LiveProduct[]> {
  setResponseHeader("Cache-Control", "no-store");
  if (admin && !(await currentAdmin()).user) throw new Error("Please sign in as Super Admin.");
  let query = productDatabase(admin)
    .from("products")
    .select("*, images:product_images(*), variants:product_variants(*)")
    .is("archived_at", null)
    .order("sort_order")
    .order("created_at");
  if (!admin) query = query.eq("active", true);
  const { data, error } = await query;
  if (error) throw new Error("Products could not be loaded. Please try again.");
  const products = (data ?? []).map(normalizeProduct);
  return admin ? products : withLiveRatings(products);
}
export function normalizeProduct(row: LiveProduct): LiveProduct {
  const product = {
    ...row,
    product_type: row.product_type ?? "fragrance",
    cosmetic_details: row.cosmetic_details ?? {},
    subcategory: row.subcategory ?? "",
    collection: row.collection ?? "",
    featured: row.featured ?? false,
    new_arrival: row.new_arrival ?? false,
    images: (row.images ?? []).sort((a, b) => a.sort_order - b.sort_order),
    variants: (row.variants ?? [])
      .filter((v) => !(v as typeof v & { archived_at?: string }).archived_at)
      .sort((a, b) => a.sort_order - b.sort_order),
  };
  return { ...product, ...productPricing(product) };
}
export async function findProduct(slug: string) {
  setResponseHeader("Cache-Control", "no-store");
  const { data, error } = await productDatabase()
    .from("products")
    .select("*, images:product_images(*), variants:product_variants(*)")
    .eq("slug", slug)
    .eq("active", true)
    .is("archived_at", null)
    .maybeSingle();
  if (error) throw new Error("Product could not be loaded.");
  return data
    ? ((await withLiveRatings([normalizeProduct(data as LiveProduct)]))[0] ?? null)
    : null;
}
const bucket = "product-images";
const safePath = /^[0-9a-f-]{36}\/(primary|hover|gallery)-[0-9a-f-]{36}\.(jpg|png|webp)$/;
export async function prepareImage(
  id: string,
  slot: "primary" | "hover" | "gallery",
  type: string,
) {
  await requireAdminWrite();
  if (!(imageTypes as readonly string[]).includes(type))
    throw new Error("Choose a JPG, PNG, or WEBP image.");
  const path = `${id}/${slot}-${randomUUID()}.${type === "image/jpeg" ? "jpg" : type === "image/png" ? "png" : "webp"}`;
  const storage = productDatabase(true).storage.from(bucket);
  const { data, error } = await storage.createSignedUploadUrl(path, { upsert: false });
  if (error || !data)
    throw new Error(`${slot === "primary" ? "Primary" : "Hover"} image upload could not start.`);
  return { path, signedUrl: data.signedUrl, url: storage.getPublicUrl(path).data.publicUrl };
}
export function imageSignature(bytes: Uint8Array, type: string) {
  if (type === "image/jpeg") return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (type === "image/png")
    return [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v);
  return (
    type === "image/webp" &&
    Buffer.from(bytes.slice(0, 4)).toString() === "RIFF" &&
    Buffer.from(bytes.slice(8, 12)).toString() === "WEBP"
  );
}
async function verifyImage(url: string, id: string, slot: "primary" | "hover" | "gallery") {
  const storage = productDatabase(true).storage.from(bucket);
  const prefix = storage.getPublicUrl("").data.publicUrl;
  if (!url.startsWith(prefix)) throw new Error(`${slot} image must be uploaded to VOIX storage.`);
  const path = url.slice(prefix.length);
  // Migrated image objects also use generated per-product keys.
  if (!safePath.test(path) || !path.startsWith(`${id}/`))
    throw new Error(`Invalid ${slot} image path.`);
  const { data, error } = await storage.download(path);
  if (error || !data || data.size <= 0 || data.size > MAX_IMAGE_BYTES)
    throw new Error(`${slot} image failed verification. Please upload it again.`);
  const type = path.endsWith(".jpg")
    ? "image/jpeg"
    : path.endsWith(".png")
      ? "image/png"
      : "image/webp";
  if (
    data.type !== type ||
    !imageSignature(new Uint8Array(await data.slice(0, 12).arrayBuffer()), type)
  )
    throw new Error(`${slot} image is not a valid JPG, PNG, or WEBP.`);
}
export async function saveProduct(input: ProductInput, existingUpdatedAt?: string) {
  await requireAdminWrite();
  const product = productInput.parse(input);
  const db = productDatabase(true);
  const { data: existing, error: readError } = await db
    .from("products")
    .select("*")
    .eq("id", product.id)
    .maybeSingle();
  if (readError) throw new Error("Product could not be checked. Try again.");
  if (existing?.archived_at) throw new Error("This product has been archived.");
  if (existing && existing.updated_at !== existingUpdatedAt)
    throw new Error(
      "This product changed in another session. Close the form and refresh before editing.",
    );
  if (!product.images.length) throw new Error("Choose a primary product image.");
  const { data: savedImages, error: imageError } = await db
    .from("product_images")
    .select("image_url")
    .eq("product_id", product.id);
  if (imageError) throw new Error("Product media could not be checked.");
  const known = new Set((savedImages ?? []).map((i) => i.image_url));
  for (const image of product.images)
    if (!known.has(image.image_url)) await verifyImage(image.image_url, product.id, "gallery");
  const { error } = await db.rpc("save_product_detail", {
    payload: product,
    expected_updated_at: existingUpdatedAt ?? null,
  });
  if (error)
    throw new Error(
      error.code === "23505"
        ? "A product with that slug or media ID already exists."
        : error.code === "P0001"
          ? error.message
          : "Product was not saved. Refresh and try again.",
    );
  const { data: saved, error: savedError } = await db
    .from("products")
    .select("*, images:product_images(*), variants:product_variants(*)")
    .eq("id", product.id)
    .single();
  if (savedError) throw new Error("Product saved. Refresh the catalog to view it.");
  return normalizeProduct(saved as LiveProduct);
}
export async function changeProduct(id: string, action: "activate" | "deactivate" | "archive") {
  await requireAdminWrite();
  const { error } = await productDatabase(true)
    .from("products")
    .update(
      action === "archive"
        ? { active: false, archived_at: new Date().toISOString() }
        : { active: action === "activate" },
    )
    .eq("id", id)
    .is("archived_at", null)
    .select()
    .single();
  if (error) throw new Error("Product could not be updated. Refresh and try again.");
  return { ok: true };
}
export async function cleanupImages(paths: string[]) {
  await requireAdminWrite();
  for (const path of paths) if (!safePath.test(path)) throw new Error("Invalid image path.");
  // Retain upload objects on ambiguous save failures: another request may be committing them.
  // Media removal changes gallery records, never historical storage URLs.
  return { ok: true };
}

async function withLiveRatings(products: LiveProduct[]) {
  const { data, error } = await productDatabase(true)
    .from("store_entries")
    .select("data")
    .eq("section", "reviews")
    .eq("status", "Approved");
  if (error) throw new Error("Reviews could not be loaded. Please try again.");
  const diffuser = products.some(
    (p) => p.product_type === "room_diffuser" || p.product_type === "diffuser_set",
  );
  const sales = diffuser
    ? await productDatabase(true).rpc("product_sales_counts")
    : { data: [], error: null };
  if (sales.error) throw new Error("Product sales could not be loaded.");
  return products.map((p) => {
    const ratings = (data ?? [])
      .filter((r) => r.data.product_id === p.id)
      .map((r) => Number(r.data.rating));
    return {
      ...p,
      sold_units: Number(
        (sales.data ?? []).find((s: { product_id: string }) => s.product_id === p.id)?.units ?? 0,
      ),
      reviews: ratings.length,
      rating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0,
    };
  });
}
