import { createHash, createHmac, randomUUID } from "node:crypto";
import { getRequestHeader, getRequestUrl, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { currentAdmin, requireAdminWrite } from "../admin/auth.server";
import { productDatabase, listProducts } from "../products/store.server";
import { resolveCart } from "../products/cart";
import { testimonyRecordId } from "../testimonials/model";
import { requireSupportedOrderDelivery } from "./delivery";
import {
  defaultSettings,
  entrySchema,
  settingsSchema,
  publicFormSchema,
  orderSchema,
  discountAmount,
  type StoreEntry,
  type StoreOrder,
} from "./model";
const db = () => productDatabase(true);
function fail(error: unknown) {
  if (error) throw new Error("Store data could not be saved or loaded. Please try again.");
}
export function publicWrite() {
  setResponseHeader("Cache-Control", "no-store");
  if (getRequestHeader("origin") !== getRequestUrl().origin)
    throw new Error("Invalid request origin.");
}

export async function uploadComingSoonImage(input: { name: string; type: string; data: string }) {
  await requireAdminWrite();
  const allowed: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  const extension = allowed[input.type];
  if (!extension) throw new Error("Choose a JPG, PNG, or WEBP image.");
  const raw = input.data.replace(/^data:[^;]+;base64,/, "");
  const bytes = Buffer.from(raw, "base64");
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw new Error("Image must be smaller than 5 MB.");
  const path = `coming-soon/${randomUUID()}.${extension}`;
  const storage = db().storage.from("product-images");
  const { error } = await storage.upload(path, bytes, { contentType: input.type, upsert: false });
  if (error) throw new Error("Image upload failed. Please try again.");
  return { url: storage.getPublicUrl(path).data.publicUrl, path };
}
export async function throttle(action: string, limit = 12, seconds = 3600) {
  const ip =
    getRequestHeader("x-vercel-forwarded-for") || getRequestHeader("x-forwarded-for") || "local";
  const key = createHmac("sha256", process.env["ADMIN_SESSION_SECRET"]!)
    .update(action + ":" + ip.split(",")[0])
    .digest("hex");
  const { data, error } = await db().rpc("store_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_seconds: seconds,
  });
  fail(error);
  if (!data) throw new Error("Too many requests. Please try again later.");
}
async function all(table: string) {
  let rows: any[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db()
      .from(table)
      .select("*")
      .order("created_at", { ascending: false })
      .range(offset, offset + 999);
    fail(error);
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < 1000) return rows;
  }
}
function withTimeout<T>(promise: Promise<T>, ms = 5000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("Store data request timed out.")), ms)),
  ]);
}
export async function adminData() {
  setResponseHeader("Cache-Control", "no-store");
  if (!(await currentAdmin()).user) throw new Error("Please sign in as Super Admin.");
  const [ordersResult, entriesResult, activityResult, settingsResult, visitsResult] = await Promise.allSettled([
    withTimeout(all("store_orders")),
    withTimeout(all("store_entries")),
    withTimeout(db().from("store_activity").select("*").order("id", { ascending: false }).limit(100)),
    withTimeout(db().from("store_settings").select("*").single()),
    withTimeout(db()
      .from("store_visits")
      .select("*")
      .gte("day", new Date(Date.now() - 366 * 86400000).toISOString().slice(0, 10))),
  ]);
  const orders = ordersResult.status === "fulfilled" ? ordersResult.value : [];
  const entries = entriesResult.status === "fulfilled" ? entriesResult.value : [];
  const activity = activityResult.status === "fulfilled" ? activityResult.value : { data: null, error: null };
  const settings = settingsResult.status === "fulfilled" ? settingsResult.value : { data: null, error: null };
  const visits = visitsResult.status === "fulfilled" ? visitsResult.value : { data: null, error: null };
  const settingsValue = settings.data?.value ?? defaultSettings;
  return {
    orders: orders as StoreOrder[],
    entries: entries as StoreEntry[],
    activity: activity.data ?? [],
    settings: settingsSchema.parse(settingsValue),
    settingsVersion: settings.data?.version as number ?? 0,
    visits: visits.data ?? [],
  };
}
export async function publicData() {
  setResponseHeader("Cache-Control", "no-store");
  const [settings, entries] = await Promise.all([
    db().from("store_settings").select("value").single(),
    db()
      .from("store_entries")
      .select("id,section,name,detail,data,created_at")
      .in("section", ["content", "blog", "pages", "reviews"])
      .in("status", ["Published", "Approved"])
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);
  fail(settings.error);
  fail(entries.error);
  return {
    paymentReady: (await import("./payments.server")).paymentReady(),
    settings: settingsSchema.parse(settings.data?.value ?? defaultSettings),
    entries: (entries.data ?? []).map((e) => ({
      ...e,
      data:
        e.section === "reviews"
          ? { product_id: e.data.product_id, rating: e.data.rating, reviewer: e.data.reviewer }
          : { slug: e.data.slug },
    })),
  };
}
export async function saveEntry(input: z.infer<typeof entrySchema>) {
  await requireAdminWrite();
  const data = entrySchema.parse(input);
  const { id, version, ...row } = data;
  if (id === testimonyRecordId || row.data.slug === "homepage-testimonials") throw new Error("Use the Testimonies page to edit this section.");
  if (id) {
    const existing = await db().from("store_entries").select("section,data").eq("id", id).single();
    fail(existing.error);
    if (!existing.data) throw new Error("Record not found.");
    if (existing.data.section !== row.section) throw new Error("Invalid record section.");
    if (
      ["subscribers", "messages"].includes(row.section) &&
      !["Subscribed", "Unsubscribed", "New", "Resolved"].includes(row.status)
    )
      throw new Error("Invalid status.");
    const result = await db()
      .from("store_entries")
      .update({
        ...row,
        data: { ...existing.data.data, ...row.data },
        version: (version ?? 0) + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("version", version ?? 0)
      .select("id");
    fail(result.error);
    if (!result.data?.length)
      throw new Error("Record changed in another session. Refresh and try again.");
  } else {
    if (["reviews", "subscribers", "messages"].includes(row.section))
      throw new Error("These records must be submitted through the storefront.");
    const result = await db().from("store_entries").insert(row);
    fail(result.error);
  }
  return { ok: true };
}
export async function saveSettings(input: {
  value: z.infer<typeof settingsSchema>;
  version: number;
}) {
  await requireAdminWrite();
  const { data, error } = await db()
    .from("store_settings")
    .update({
      value: settingsSchema.parse(input.value),
      version: input.version + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("id", true)
    .eq("version", input.version)
    .select("id");
  fail(error);
  if (!data?.length) throw new Error("Settings changed. Refresh and try again.");
  return { ok: true };
}
export async function submitForm(input: z.infer<typeof publicFormSchema>) {
  publicWrite();
  await throttle("forms");
  const p = publicFormSchema.parse(input);
  if (p.kind === "subscribe") {
    const { error } = await db()
      .from("store_entries")
      .upsert(
        {
          section: "subscribers",
          name: p.email.toLowerCase(),
          detail: p.name,
          status: "Subscribed",
          data: { consent_at: new Date().toISOString() },
        },
        { onConflict: "id", ignoreDuplicates: true },
      );
    if (error?.code !== "23505") fail(error);
  }
  if (p.kind === "contact") {
    const { error } = await db()
      .from("store_entries")
      .insert({
        section: "messages",
        name: p.topic,
        detail: p.detail,
        status: "New",
        data: { email: p.email, phone: p.phone, reviewer: p.name },
      });
    fail(error);
  }
  if (p.kind === "review") {
    const { data: product, error } = await db()
      .from("products")
      .select("id,name")
      .eq("id", p.product_id)
      .eq("active", true)
      .is("archived_at", null)
      .single();
    fail(error);
    if (!product) throw new Error("Product is unavailable.");
    const { error: err } = await db()
      .from("store_entries")
      .insert({
        section: "reviews",
        name: product.name,
        detail: p.detail,
        status: "Pending",
        data: { product_id: p.product_id, rating: p.rating, email: p.email, reviewer: p.name },
      });
    fail(err);
  }
  return { ok: true };
}
export async function couponQuote(input: {
  code: string;
  items: z.infer<typeof orderSchema>["items"];
}) {
  publicWrite();
  await throttle("coupon", 30);
  const items = resolveCart(await listProducts(), input.items);
  if (items.some((i) => !i.available)) throw new Error("Update unavailable items in your bag.");
  const subtotal = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const { data, error } = await db()
    .from("store_entries")
    .select("*")
    .eq("section", "discounts")
    .ilike("name", input.code.trim().replace(/[%_]/g, ""))
    .eq("status", "Active")
    .maybeSingle();
  fail(error);
  return { code: input.code.trim().toUpperCase(), discount: discountAmount(data, subtotal) };
}
export async function submitOrder(input: z.infer<typeof orderSchema>) {
  publicWrite();
  await throttle("checkout", 15);
  const p = orderSchema.parse(input);
  // The existing order transaction cannot yet atomically validate and persist an Uber quote.
  // Never silently charge standard shipping for an Uber selection.
  requireSupportedOrderDelivery(p.delivery);
  const hash = createHash("sha256").update(JSON.stringify(p)).digest("hex");
  const { data, error } = await db().rpc("store_create_order", {
    p: {
      ...p,
      address: { ...p.address, billing: p.billing },
      customer: `${p.address.first} ${p.address.last}`,
      request_hash: hash,
    },
  });
  if (error)
    throw new Error(
      error.code === "P0001"
        ? error.message
        : "Your order request could not be saved. Please try again.",
    );
  const result = data as { reference: string; total: number; shipping: number | null };
  let paymentUrl: string | null = null;
  let paymentMessage = "";
  try {
    paymentUrl = await (await import("./payments.server")).paymentLink(result.reference);
  } catch (e) {
    paymentMessage = e instanceof Error ? e.message : "Payment link unavailable. Contact VOIX.";
  }
  await (await import("./sms.server")).notifyOrderSms(result.reference, "created").catch(() => undefined);
  return { ...result, paymentUrl, paymentMessage };
}
export async function updateOrder(p: {
  id: string;
  version: number;
  status: string;
  payment: string;
  shipping?: number | undefined;
}) {
  await requireAdminWrite();
  const previous = await db().from("store_orders").select("reference,status").eq("id", p.id).single();
  if (previous.error || !previous.data) throw new Error("Order could not be loaded.");
  const { error } = await db().rpc("store_update_order", {
    p_id: p.id,
    p_version: p.version,
    p_status: p.status,
    p_payment: p.payment,
    p_shipping: p.shipping ?? null,
  });
  if (error)
    throw new Error(error.code === "P0001" ? error.message : "Order could not be updated.");
  const smsMessage = previous.data.status !== p.status
    ? await (await import("./sms.server")).notifyOrderSms(previous.data.reference, "status", p.version + 1).catch(() => "Order saved; SMS unavailable.")
    : "";
  return { ok: true, smsMessage };
}
export async function trackOrder(p: { reference: string; email: string }) {
  publicWrite();
  await throttle("tracking", 20);
  const { data, error } = await db()
    .from("store_orders")
    .select("reference,status,payment_status,updated_at,delivery_method,uber_status,uber_estimated_delivery,uber_tracking_url")
    .eq("reference", p.reference.replace(/^#/, "").toUpperCase())
    .eq("email", p.email.toLowerCase())
    .maybeSingle();
  fail(error);
  return data ? { ...data, uber_tracking_url: (await import("./delivery")).deliveryTrackingUrl(data.uber_tracking_url) } : null;
}
export async function visit() {
  publicWrite();
  try {
    await throttle("visit:" + new Date().toISOString().slice(0, 10), 1, 86400);
    const country = getRequestHeader("x-vercel-ip-country") ?? "Unknown";
    const { error } = await db().rpc("store_visit", {
      p_country: /^[A-Z]{2}$/.test(country) ? country : "Unknown",
    });
    fail(error);
  } catch {
    /* Traffic measurement never blocks browsing. */
  }
  return { ok: true };
}
