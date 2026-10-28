import { timingSafeEqual } from "node:crypto";
import { productDatabase } from "../products/store.server";
import type { StoreOrder } from "./model";
import { paystackTestReady, paystackTestLink, verifyPaystackTest } from "./paystack.server";
export const paymentReady = paystackTestReady;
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
export const paymentLink = paystackTestLink;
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
  if (id === "0") return verifyPaystackTest(reference);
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
