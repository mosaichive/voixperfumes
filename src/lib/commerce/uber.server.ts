import { createHash } from "node:crypto";

const API = "https://api.uber.com";
const AUTH = "https://auth.uber.com/oauth/v2/token";

export type UberConfig = {
  enabled: boolean;
  clientId: string;
  clientSecret: string;
  customerId: string;
  environment: "sandbox" | "production";
  mode: "sandbox" | "production";
};

export function uberConfig(env: NodeJS.ProcessEnv = process.env): UberConfig {
  const environment = env["UBER_DIRECT_ENVIRONMENT"] === "production" ? "production" : "sandbox";
  return {
    enabled: env["UBER_DIRECT_ENABLED"] === "true",
    clientId: env["UBER_DIRECT_CLIENT_ID"] ?? "",
    clientSecret: env["UBER_DIRECT_CLIENT_SECRET"] ?? "",
    customerId: env["UBER_DIRECT_CUSTOMER_ID"] ?? "",
    environment,
    mode: environment,
  };
}

export function uberReady(config = uberConfig()) {
  return config.enabled && Boolean(config.clientId && config.clientSecret && config.customerId);
}

/** Compatibility status used by the authenticated admin connection check. */
export async function testConnection() {
  const config = uberConfig();
  if (!uberReady(config)) return { ok: false, message: uberUnavailableMessage() };
  await accessToken(config);
  return { ok: true, message: `Uber Direct ${config.environment} authentication succeeded.` };
}

/** Quotes are deliberately fail-closed until the checkout address is mapped to an Uber address. */
export async function quote(address: { address: string; city: string; region: string; postal: string; country: string }) {
  if (!uberReady()) throw new Error(uberUnavailableMessage());
  const config = uberConfig();
  const pickup: UberAddress = { street_address: ["Ontario Street"], city: "Accra", state: "Greater Accra", country: "GH" };
  const dropoff: UberAddress = { street_address: [address.address], city: address.city, state: address.region, zip_code: address.postal, country: address.country === "Ghana" ? "GH" : address.country };
  const result = await quoteDelivery(pickup, dropoff, config);
  return { id: result.id, fee: result.fee, currency: result.currency, expires: result.expires_at ?? null, eta: null, minutes: result.duration ?? null };
}

export async function refreshDelivery(_reference: string) {
  throw new Error(uberUnavailableMessage());
}

export async function uberWebhook(_request: Request) {
  return new Response(JSON.stringify({ ok: false, message: uberUnavailableMessage() }), { status: 503, headers: { "content-type": "application/json" } });
}

export function uberUnavailableMessage() {
  return "Uber delivery is currently unavailable for this address.";
}

type Token = { access_token: string; expires_in: number };
let tokenCache: { token: string; expiresAt: number; key: string } | null = null;

async function accessToken(config: UberConfig) {
  if (!uberReady(config)) throw new Error(uberUnavailableMessage());
  const key = createHash("sha256").update(config.clientId + config.customerId).digest("hex");
  if (tokenCache?.key === key && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.token;
  const response = await fetch(AUTH, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, grant_type: "client_credentials", scope: "eats.deliveries" }),
  });
  if (!response.ok) throw new Error("Uber delivery authentication failed.");
  const data = (await response.json()) as Token;
  if (!data.access_token || !Number.isFinite(data.expires_in)) throw new Error("Uber returned an invalid access token.");
  tokenCache = { key, token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

export type UberAddress = { street_address: string[]; city: string; state?: string; zip_code?: string; country: string };
export type UberQuote = { id: string; fee: number; currency: string; expires_at?: string; duration?: number };

export async function quoteDelivery(pickup: UberAddress, dropoff: UberAddress, config = uberConfig()): Promise<UberQuote> {
  const token = await accessToken(config);
  const response = await fetch(`${API}/v1/customers/${encodeURIComponent(config.customerId)}/delivery_quotes`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ pickup_address: JSON.stringify(pickup), dropoff_address: JSON.stringify(dropoff) }),
  });
  if (!response.ok) throw new Error(uberUnavailableMessage());
  const data = await response.json() as Record<string, unknown>;
  if (typeof data["id"] !== "string" || typeof data["fee"] !== "number") throw new Error(uberUnavailableMessage());
  return { id: data["id"] as string, fee: data["fee"] as number, currency: typeof data["currency"] === "string" ? data["currency"] : "GHS", ...(typeof data["expires_at"] === "string" ? { expires_at: data["expires_at"] } : {}), ...(typeof data["duration"] === "number" ? { duration: data["duration"] } : {}) };
}

export function quoteIsValid(quote: Pick<UberQuote, "expires_at">, now = Date.now()) {
  return Boolean(quote.expires_at && Date.parse(quote.expires_at) > now);
}

export async function createDelivery(input: { quoteId: string; quoteExpiresAt: string; pickup: UberAddress; dropoff: UberAddress; orderReference: string; customerName: string; customerPhone: string }, config = uberConfig()) {
  if (!quoteIsValid({ expires_at: input.quoteExpiresAt })) throw new Error("Uber delivery quote has expired.");
  const token = await accessToken(config);
  const response = await fetch(`${API}/v1/customers/${encodeURIComponent(config.customerId)}/deliveries`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "idempotency-key": input.orderReference },
    body: JSON.stringify({ quote_id: input.quoteId, pickup_address: JSON.stringify(input.pickup), dropoff_address: JSON.stringify(input.dropoff), dropoff_contact: { name: input.customerName, phone: input.customerPhone }, external_id: input.orderReference }),
  });
  if (!response.ok) throw new Error("Uber delivery could not be created.");
  const data = await response.json() as Record<string, unknown>;
  return { id: String(data["id"] ?? ""), trackingUrl: typeof data["tracking_url"] === "string" ? data["tracking_url"] : null, status: typeof data["status"] === "string" ? data["status"] : "pending" };
}

export function webhookEventKey(body: unknown) {
  return createHash("sha256").update(JSON.stringify(body)).digest("hex");
}
