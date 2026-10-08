import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { setResponseHeader } from "@tanstack/react-start/server";
import { currentAdmin, requireAdminWrite } from "../admin/auth.server";
import {
  imageTypes,
  MAX_IMAGE_BYTES,
  productInput,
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
    .select("*")
    .is("archived_at", null)
    .order("sort_order")
    .order("created_at");
  if (!admin) query = query.eq("active", true);
  const { data, error } = await query;
  if (error) throw new Error("Products could not be loaded. Please try again.");
  return data as LiveProduct[];
}
const bucket = "product-images";
const safePath = /^[0-9a-f-]{36}\/(primary|hover)-[0-9a-f-]{36}\.(jpg|png|webp)$/;
export async function prepareImage(id: string, slot: "primary" | "hover", type: string) {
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
async function verifyImage(url: string, id: string, slot: "primary" | "hover") {
  const storage = productDatabase(true).storage.from(bucket);
  const prefix = storage.getPublicUrl("").data.publicUrl;
  if (!url.startsWith(prefix)) throw new Error(`${slot} image must be uploaded to VOIX storage.`);
  const path = url.slice(prefix.length);
  // Migrated image objects also use generated per-product keys.
  if (!safePath.test(path) || !path.startsWith(`${id}/${slot}-`))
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
  if (product.primary_image_url !== existing?.primary_image_url)
    await verifyImage(product.primary_image_url, product.id, "primary");
  if (product.hover_image_url && product.hover_image_url !== existing?.hover_image_url)
    await verifyImage(product.hover_image_url, product.id, "hover");
  const result = existing
    ? await db
        .from("products")
        .update(product)
        .eq("id", product.id)
        .eq("updated_at", existingUpdatedAt!)
        .select()
        .single()
    : await db.from("products").insert(product).select().single();
  if (result.error)
    throw new Error(
      result.error.code === "23505"
        ? "A product with that slug already exists."
        : "Product was not saved. Refresh and try again.",
    );
  return result.data as LiveProduct;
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
  const db = productDatabase(true);
  for (const path of paths) {
    if (!safePath.test(path)) throw new Error("Invalid image path.");
    const url = db.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    const { data, error } = await db
      .from("products")
      .select("id")
      .or(`primary_image_url.eq.${url},hover_image_url.eq.${url}`)
      .limit(1);
    // Keep objects whenever their safety cannot be established, including archived products.
    if (!error && data?.length === 0) await db.storage.from(bucket).remove([path]);
  }
  return { ok: true };
}
