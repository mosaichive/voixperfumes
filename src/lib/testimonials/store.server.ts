import { setResponseHeader } from "@tanstack/react-start/server";
import { currentAdmin, requireAdminWrite } from "../admin/auth.server";
import { productDatabase } from "../products/store.server";
import { defaultTestimonies, saveTestimoniesSchema, testimonySectionSchema, testimonySlug, testimonyRecordId } from "./model";
import type { z } from "zod";

async function read() {
  setResponseHeader("Cache-Control", "no-store");
  // The dedicated content record is intentionally public; never expose other store entries.
  const { data, error } = await productDatabase(true).from("store_entries")
    .select("version,data").eq("section", "content").eq("id", testimonyRecordId).maybeSingle();
  if (error) throw new Error("Testimonies could not be loaded. Please try again.");
  return { value: data ? testimonySectionSchema.parse(data.data.testimonies) : defaultTestimonies,
    version: data ? Number(data.version) : null };
}
export async function publicTestimonies() {
  const { value } = await read();
  return value.enabled ? value : { ...value, items: [] };
}
export async function adminTestimonies() {
  if (!(await currentAdmin()).user) throw new Error("Please sign in as Super Admin.");
  return read();
}
export async function saveTestimonies(input: z.infer<typeof saveTestimoniesSchema>) {
  await requireAdminWrite();
  const { value, version } = saveTestimoniesSchema.parse(input);
  const row = { section: "content", name: value.heading, detail: value.eyebrow,
    status: "Published", data: { slug: testimonySlug, testimonies: value } };
  const database = productDatabase(true);
  if (version === null) {
    // A fixed primary key prevents duplicate first-time saves without a schema change.
    const { error } = await database.from("store_entries").insert({ ...row, id: testimonyRecordId });
    if (error) throw new Error("Testimonies could not be saved. Refresh and try again.");
  } else {
    const { data, error } = await database.from("store_entries")
      .update({ ...row, version: version + 1, updated_at: new Date().toISOString() })
      .eq("section", "content").eq("id", testimonyRecordId).eq("version", version).select("id");
    if (error) throw new Error("Testimonies could not be saved. Please try again.");
    if (!data?.length) throw new Error("Testimonies changed in another session. Refresh before editing.");
  }
  return { ok: true };
}