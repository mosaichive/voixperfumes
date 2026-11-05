import { createHmac, timingSafeEqual } from "node:crypto";
import { productDatabase } from "../products/store.server";
import { defaultSettings, settingsSchema, type StoreSettings } from "./model";
import { deliveryEventSchema, deliveryTrackingUrl, eligibleForUberDispatch } from "./delivery";

/** Uber Direct (not Uber Eats). Credentials stay server-side. */
const API = "https://api.uber.com/v1/customers";
const db = () => productDatabase(true);

export class UberError extends Error {
  constructor(message: string, public code: "config" | "auth" | "unserviceable" | "expired" | "api") {
    super(message);
  }
}
export const UNAVAILABLE = "Uber delivery is currently unavailable for this address.";

export function uberConfig() {
  const clientId = process.env["UBER_DIRECT_CLIENT_ID"];
  const secret = process.env["UBER_DIRECT_CLIENT_SECRET"];
  const customer = process.env["UBER_DIRECT_CUSTOMER_ID"];
  if (!clientId || !secret || !customer) return null;
  const mode = process.env["UBER_DIRECT_MODE"] === "production" ? "production" : "sandbox";
  return { clientId, secret, customer, mode } as const;
}

async function token(force = false): Promise<string> {
  const cfg = uberConfig();
  if (!cfg) throw new UberError("Uber Direct is not connected.", "config");
  if (!force) {
    const { data } = await db().from("uber_token_cache").select("*").eq("id", true).maybeSingle();
    if (data && new Date(data.expires_at).getTime() > Date.now() + 60_000) return data.access_token;
  }
  const res = await fetch("https://auth.uber.com/oauth/v2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.secret,
      grant_type: "client_credentials",
      scope: "eats.deliveries",
    }),
    signal: AbortSignal.timeout(15000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) {
    console.error("Uber token failed", res.status, body?.error);
    throw new UberError("Uber Direct rejected the credentials.", "auth");
  }
  const expires = new Date(Date.now() + Number(body.expires_in ?? 3600) * 1000).toISOString();
  await db().from("uber_token_cache").upsert({ id: true, access_token: body.access_token, expires_at: expires });
  return body.access_token as string;
}

async function uber(path: string, body?: unknown, retry = true): Promise<any> {
  const cfg = uberConfig();
  if (!cfg) throw new UberError("Uber Direct is not connected.", "config");
  const res = await fetch(`${API}/${cfg.customer}${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${await token(!retry)}`, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 401 && retry) return uber(path, body, false);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("Uber API request failed", res.status);
    const code = String(data?.code ?? "");
    if (/address_undeliverable|unknown_location|outside|undeliverable|invalid_params/.test(code))
      throw new UberError(UNAVAILABLE, "unserviceable");
    if (/expired/.test(code)) throw new UberError("The Uber quote expired.", "expired");
    if (res.status === 401 || res.status === 403) throw new UberError("Uber Direct rejected the credentials.", "auth");
    throw new UberError("Uber Direct is unavailable right now.", "api");
  }
  return data;
}

export async function storeSettings(): Promise<StoreSettings> {
  const { data } = await db().from("store_settings").select("value").single();
  return settingsSchema.parse(data?.value ?? defaultSettings);
}
type Addr = { address: string; apartment?: string | undefined; city: string; region: string; postal?: string; country: string };
export function uberAddress(a: Addr) {
  return JSON.stringify({
    street_address: [a.address, a.apartment].filter(Boolean),
    city: a.city,
    state: a.region,
    zip_code: a.postal ?? "",
    country: a.country === "Ghana" ? "GH" : a.country,
  });
}
const pickupAddress = (s: StoreSettings) =>
  uberAddress({ address: s.uberPickupAddress, city: s.uberPickupCity, region: s.uberPickupRegion, country: "Ghana" });
const e164 = (p: string) => {
  const d = p.replace(/[^\d+]/g, "");
  return d.startsWith("+") ? d : d.startsWith("0") ? "+233" + d.slice(1) : "+" + d;
};

export type UberQuote = { id: string; fee: number; currency: string; expires: string | null; eta: string | null; minutes: number | null };
/** Real quote from Uber. Fee is converted from minor units; never estimated. */
export async function quote(dropoff: Addr & { phone: string }): Promise<UberQuote> {
  // Enable only after the merchant confirms the current response contract and fee units.
  if (process.env["UBER_DIRECT_QUOTES_ENABLED"] !== "true") throw new UberError(UNAVAILABLE, "config");
  const s = await storeSettings();
  const q = await uber("/delivery_quotes", {
    pickup_address: pickupAddress(s),
    dropoff_address: uberAddress(dropoff),
    pickup_phone_number: e164(s.uberPickupPhone),
    dropoff_phone_number: e164(dropoff.phone),
  });
  if (typeof q?.fee !== "number" || !q.id) throw new UberError(UNAVAILABLE, "unserviceable");
  const currency = String(q.currency ?? q.currency_type ?? "").toUpperCase();
  if (currency !== "GHS") throw new UberError(UNAVAILABLE, "unserviceable");
  return {
    id: String(q.id),
    fee: Math.round(q.fee) / 100,
    currency,
    expires: q.expires ?? null,
    eta: q.dropoff_eta ?? null,
    minutes: typeof q.duration === "number" ? q.duration : null,
  };
}

/** Called only after payment is confirmed. Safe to retry: claim + idempotency key prevent duplicates. */
export async function createDeliveryForOrder(reference: string) {
  // Dispatch stays opt-in until the merchant has validated the provider contract.
  if (!uberConfig() || process.env["UBER_DIRECT_DISPATCH_ENABLED"] !== "true") return;
  const { data: candidate, error: readError } = await db().from("store_orders").select("payment_status,status,delivery_method,uber_delivery_id").eq("reference", reference).single();
  if (readError || !candidate || !eligibleForUberDispatch(candidate)) return;
  const { data: claimed, error } = await db().rpc("store_claim_uber_delivery", { p_reference: reference });
  if (error || !claimed) return;
  const { data: o } = await db().from("store_orders").select("*").eq("reference", reference).single();
  if (!o) return;
  const pending = async (msg: string) =>
    db().from("store_orders").update({ uber_status: "Delivery Pending", uber_error: msg, uber_updated_at: new Date().toISOString() }).eq("reference", reference);
  try {
    const s = await storeSettings();
    let quoteId: string = o.uber_quote_id;
    if (!o.uber_quote_expires || new Date(o.uber_quote_expires).getTime() < Date.now() + 60_000) {
      const fresh = await quote(o.address);
      if (fresh.fee > Number(o.uber_delivery_fee)) {
        await pending(`Quote expired; Uber's new fee ${fresh.currency} ${fresh.fee.toFixed(2)} is above the ${Number(o.uber_delivery_fee).toFixed(2)} paid. Arrange delivery manually or retry later.`);
        return;
      }
      quoteId = fresh.id;
    }
    const d = await uber("/deliveries", {
      quote_id: quoteId,
      idempotency_key: reference,
      external_id: reference,
      pickup_name: s.name,
      pickup_address: pickupAddress(s),
      pickup_phone_number: e164(s.uberPickupPhone),
      dropoff_name: o.customer,
      dropoff_address: uberAddress(o.address),
      dropoff_phone_number: e164(o.address.phone),
      manifest_items: (o.items as { name: string; quantity: number }[]).map((i) => ({ name: i.name, quantity: i.quantity, size: "small" })),
      manifest_total_value: Math.round(Number(o.subtotal) * 100),
      ...(uberConfig()?.mode === "sandbox" ? { test_specifications: { robo_courier_specification: { mode: "auto" } } } : {}),
    });
    await db().from("store_orders").update({
      uber_delivery_id: d.id,
      uber_tracking_url: deliveryTrackingUrl(d.tracking_url),
      uber_status: String(d.status ?? "pending"),
      uber_estimated_delivery: d.dropoff_eta ?? o.uber_estimated_delivery,
      uber_error: null,
      uber_created_at: new Date().toISOString(),
      uber_updated_at: new Date().toISOString(),
    }).eq("reference", reference);
  } catch (e) {
    await pending(e instanceof Error ? e.message : "Uber delivery could not be created.");
  }
}

export async function refreshDelivery(reference: string) {
  const { data: o } = await db().from("store_orders").select("uber_delivery_id").eq("reference", reference).single();
  if (!o?.uber_delivery_id) return;
  const d = await uber(`/deliveries/${encodeURIComponent(o.uber_delivery_id)}`);
  await db().from("store_orders").update({
    uber_status: String(d.status), uber_tracking_url: deliveryTrackingUrl(d.tracking_url),
    uber_estimated_delivery: d.dropoff_eta ?? null, uber_updated_at: new Date().toISOString(),
  }).eq("reference", reference);
}

export async function testConnection() {
  const cfg = uberConfig();
  if (!cfg) return { connected: false, mode: null, message: "Uber Direct credentials are missing." };
  await token(true);
  return { connected: true, mode: cfg.mode, message: `Connected to Uber Direct (${cfg.mode}).` };
}

/** Uber signs webhooks with HMAC-SHA256 of the raw body using the webhook signing key. */
export async function uberWebhook(request: Request) {
  const key = process.env["UBER_DIRECT_WEBHOOK_SECRET"];
  if (!key) return new Response("Unavailable", { status: 503 });
  const body = await request.text();
  if (body.length > 65536) return new Response("Payload too large", { status: 413 });
  const sig = (request.headers.get("x-uber-signature") ?? request.headers.get("x-postmates-signature") ?? "").toLowerCase();
  const expected = createHmac("sha256", key).update(body).digest("hex");
  if (!/^[a-f0-9]{64}$/.test(sig) || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected)))
    return new Response("Unauthorized", { status: 401 });
  try {
    const parsed = deliveryEventSchema.safeParse(JSON.parse(body));
    if (!parsed.success) return new Response("Invalid event", { status: 400 });
    const e = parsed.data;
    const id = String(e.delivery_id ?? e.data?.id ?? "");
    const status = String(e.status ?? e.data?.status ?? "");
    if (id && status) {
      let update = db().from("store_orders").update({
        uber_status: status,
        uber_tracking_url: e.data?.tracking_url == null ? undefined : deliveryTrackingUrl(e.data.tracking_url),
        uber_estimated_delivery: e.data?.dropoff_eta ?? undefined,
        uber_updated_at: e.data?.updated ?? new Date().toISOString(),
      }).eq("uber_delivery_id", id);
      if (e.data?.updated) update = update.or(`uber_updated_at.is.null,uber_updated_at.lt.${e.data.updated}`);
      const { error } = await update;
      if (error) throw error;
    }
    return Response.json({ received: true });
  } catch {
    console.error("Uber webhook could not be processed");
    return new Response("Retry", { status: 500 });
  }
}
