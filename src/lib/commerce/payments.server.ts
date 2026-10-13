import { createHash, timingSafeEqual } from "node:crypto";
import { productDatabase } from "../products/store.server";
import type { StoreOrder } from "./model";
export const paymentReady = () =>
  Boolean(
    process.env["FLUTTERWAVE_SECRET_KEY"] &&
    process.env["FLUTTERWAVE_SECRET_HASH"] &&
    process.env["STORE_PUBLIC_URL"],
  );
async function flutterwave(path: string, body?: unknown) {
  const key = process.env["FLUTTERWAVE_SECRET_KEY"];
  if (!key) throw new Error("Flutterwave is not activated.");
  const response = await fetch(`https://api.flutterwave.com/v3/${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json();
  if (!response.ok || result.status !== "success")
    throw new Error("Flutterwave could not complete this request. Please try again.");
  return result.data;
}
export async function paymentLink(reference: string) {
  if (!paymentReady()) return null;
  const db = productDatabase(true);
  let { data, error } = await db
    .from("store_orders")
    .select("*")
    .eq("reference", reference)
    .single();
  if (error || !data) throw new Error("Order not found.");
  let order = data as StoreOrder;
  if (order.shipping === null || order.payment_status !== "Unpaid" || order.status === "Cancelled")
    return null;
  // Reserve inventory atomically before handing off to a payment provider.
  if (!order.stock_reserved) {
    const r = await db.rpc("store_update_order", {
      p_id: order.id,
      p_version: order.version,
      p_status: "Processing",
      p_payment: "Unpaid",
      p_shipping: null,
    });
    if (r.error) throw new Error("Inventory changed. Contact VOIX with your order reference.");
  }
  const amount = Number(order.total).toFixed(2);
  const currency = "GHS";
  const email = order.email;
  const secretHash = createHash("sha256")
    .update(process.env["FLUTTERWAVE_SECRET_KEY"]!)
    .digest("hex");
  const payload_hash = createHash("sha256")
    .update(amount + currency + email + order.reference + secretHash)
    .digest("hex");
  const base = new URL(process.env["STORE_PUBLIC_URL"]!);
  if (base.protocol !== "https:") throw new Error("Payment return URL must use HTTPS.");
  const result = await flutterwave("payments", {
    tx_ref: order.reference,
    amount,
    currency,
    payment_options: "card,mobilemoneyghana",
    redirect_url: new URL("/payment-return", base).href,
    customer: { email, name: order.customer, phonenumber: order.address.phone },
    customizations: { title: "VOIX", description: `Order ${order.reference}` },
    payload_hash,
  });
  const link = new URL(result.link);
  if (
    link.protocol !== "https:" ||
    !(link.hostname === "flutterwave.com" || link.hostname.endsWith(".flutterwave.com"))
  )
    throw new Error("Unexpected payment link.");
  return link.href;
}
export function verifiedPaymentMatches(
  transaction: { status?: string; currency?: string; amount?: number; tx_ref?: string },
  order: Pick<StoreOrder, "reference" | "total" | "shipping">,
) {
  return (
    transaction.status === "successful" &&
    transaction.currency === "GHS" &&
    transaction.tx_ref === order.reference &&
    order.shipping !== null &&
    Math.round(Number(transaction.amount) * 100) === Math.round(Number(order.total) * 100)
  );
}
export async function verifyPayment(id: string, reference: string) {
  if (!/^\d{1,30}$/.test(id) || !/^VX[A-F0-9]{16}$/.test(reference))
    throw new Error("Invalid payment reference.");
  const transaction = await flutterwave(`transactions/${id}/verify`);
  const db = productDatabase(true);
  const { data: order, error } = await db
    .from("store_orders")
    .select("*")
    .eq("reference", reference)
    .single();
  if (error || !order || !verifiedPaymentMatches(transaction, order))
    throw new Error(
      "Payment has not been verified. Please contact VOIX with your order reference.",
    );
  const { error: saveError } = await db.rpc("store_confirm_payment", {
    p_reference: reference,
    p_transaction: id,
    p_amount: transaction.amount,
  });
  if (saveError)
    throw new Error("Payment received but confirmation is still pending. Please contact VOIX.");
  return {
    reference,
    message:
      order.status === "Cancelled" || order.payment_status === "Refunded"
        ? "Payment received for an inactive order. Please contact VOIX for review."
        : "Your payment is confirmed. Thank you for choosing VOIX.",
  };
}
export async function webhook(request: Request) {
  const expected = process.env["FLUTTERWAVE_SECRET_HASH"],
    provided = request.headers.get("verif-hash");
  if (
    !expected ||
    !provided ||
    Buffer.byteLength(expected) !== Buffer.byteLength(provided) ||
    !timingSafeEqual(Buffer.from(expected), Buffer.from(provided))
  )
    return new Response("Unauthorized", { status: 401 });
  try {
    const body = await request.text();
    if (body.length > 65536) return new Response("Payload too large", { status: 413 });
    const event = JSON.parse(body);
    if (event.event === "charge.completed" && event.data?.status === "successful")
      await verifyPayment(String(event.data.id), String(event.data.tx_ref));
    return Response.json({ received: true });
  } catch {
    return new Response("Verification pending", { status: 503 });
  }
}
