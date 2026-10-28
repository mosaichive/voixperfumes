import { createHmac, timingSafeEqual } from "node:crypto";
import { productDatabase } from "../products/store.server";
import type { StoreOrder } from "./model";

export function paystackTestReady() {
  return Boolean(process.env["PAYSTACK_SECRET_KEY"]?.startsWith("sk_test_") && process.env["STORE_PUBLIC_URL"]);
}
function testKey() {
  const key = process.env["PAYSTACK_SECRET_KEY"];
  if (!key?.startsWith("sk_test_")) throw new Error("Paystack requires a test secret key. Live payments are disabled.");
  return key;
}
async function paystack(path: string, body?: unknown) {
  const response = await fetch(`https://api.paystack.co/${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${testKey()}`, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json();
  if (!response.ok || result.status !== true) throw new Error("Paystack test checkout is unavailable. Please try again.");
  return result.data;
}
async function getOrder(reference: string) {
  if (!/^VX[A-F0-9]{16}$/.test(reference)) throw new Error("Invalid payment reference.");
  const { data, error } = await productDatabase(true).from("store_orders").select("*").eq("reference", reference).single();
  if (error || !data) throw new Error("Order not found.");
  return data as StoreOrder;
}
export async function paystackTestLink(reference: string) {
  if (!paystackTestReady()) return null;
  const order = await getOrder(reference);
  if (order.shipping === null || order.payment_status !== "Unpaid" || order.status === "Cancelled") return null;
  const base = new URL(process.env["STORE_PUBLIC_URL"]!);
  if (base.protocol !== "https:") throw new Error("Payment return URL must use HTTPS.");
  // Test checkout does not reserve real inventory or mark a real order paid.
  const result = await paystack("transaction/initialize", {
    reference: order.reference,
    email: order.email,
    amount: Math.round(Number(order.total) * 100),
    currency: "GHS",
    callback_url: new URL("/payment-return", base).href,
    metadata: { order_reference: order.reference, test_only: true },
  });
  const url = new URL(result.authorization_url);
  if (url.protocol !== "https:" || url.hostname !== "checkout.paystack.com") throw new Error("Unexpected payment link.");
  return url.href;
}
export function paystackTestMatches(transaction: { domain?: string; status?: string; reference?: string; currency?: string; amount?: number }, order: Pick<StoreOrder, "reference" | "total" | "shipping">) {
  return transaction.domain === "test" && transaction.status === "success" && transaction.reference === order.reference && transaction.currency === "GHS" && order.shipping !== null && Number.isSafeInteger(transaction.amount) && transaction.amount === Math.round(Number(order.total) * 100);
}
export async function verifyPaystackTest(reference: string) {
  const order = await getOrder(reference);
  const transaction = await paystack(`transaction/verify/${encodeURIComponent(reference)}`);
  if (!paystackTestMatches(transaction, order)) throw new Error("Test payment has not been verified. Please contact VOIX with your order reference.");
  return { reference, message: "Paystack test payment verified. No real payment was collected. This order remains unpaid and will not be fulfilled automatically." };
}
export async function paystackWebhook(request: Request) {
  if (!paystackTestReady()) return new Response("Unavailable", { status: 503 });
  const body = await request.text();
  if (body.length > 65536) return new Response("Payload too large", { status: 413 });
  const signature = request.headers.get("x-paystack-signature") ?? "";
  const expected = createHmac("sha512", testKey()).update(body).digest("hex");
  if (!/^[a-f0-9]{128}$/.test(signature) || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return new Response("Unauthorized", { status: 401 });
  try {
    const event = JSON.parse(body);
    if (event.event === "charge.success") await verifyPaystackTest(String(event.data?.reference));
    return Response.json({ received: true });
  } catch { return new Response("Verification pending", { status: 503 }); }
}
