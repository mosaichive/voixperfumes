import { productDatabase } from "../products/store.server";
import type { StoreOrder } from "./model";

export function smsConfig() {
  const key = process.env["AFRICASTALKING_API_KEY"]?.trim();
  const mode = process.env["AFRICASTALKING_MODE"] ?? "sandbox";
  const username = mode === "sandbox" ? "sandbox" : process.env["AFRICASTALKING_USERNAME"]?.trim();
  if (!key || !username || !["sandbox", "live"].includes(mode)) return null;
  // Live sending needs an explicit second switch and approved sender ID.
  const sender = process.env["AFRICASTALKING_SENDER_ID"]?.trim();
  if (mode === "live" && (process.env["AFRICASTALKING_LIVE_ENABLED"] !== "true" || !sender)) return null;
  return { key, mode, username, sender, endpoint: mode === "sandbox" ? "https://api.sandbox.africastalking.com/version1/messaging" : "https://api.africastalking.com/version1/messaging" };
}
export function smsPhone(phone: string, country: string) {
  let value = phone.replace(/[\s().-]/g, "");
  if (value.startsWith("00")) value = "+" + value.slice(2);
  if (/^(ghana|gh)$/i.test(country) && /^0\d{9}$/.test(value)) value = "+233" + value.slice(1);
  if (!/^\+[1-9]\d{7,14}$/.test(value)) throw new Error("SMS requires a phone number with country code.");
  return value;
}
export function orderSms(order: Pick<StoreOrder, "reference" | "status" | "mode">, event: string) {
  const prefix = `VOIX: Order ${order.reference}`;
  if (event === "created") return `${prefix} request received. This is not a payment confirmation. We will confirm payment and delivery details. Thank you.`;
  if (order.status === "Processing") return `${prefix} is being prepared. We will send another update when it is dispatched or ready for collection.`;
  if (order.status === "Shipped") return order.mode === "pickup" ? `${prefix} is ready for collection. Please contact VOIX to arrange pickup.` : `${prefix} has been dispatched. Contact VOIX if you need delivery assistance.`;
  if (order.status === "Completed") return `${prefix} has been marked completed. Thank you for choosing VOIX. Contact us if you have not received it.`;
  if (order.status === "Cancelled") return `${prefix} has been cancelled. Contact VOIX if you need assistance. This message does not confirm a refund.`;
  return null;
}
export async function sendSms(to: string, message: string) {
  const config = smsConfig();
  if (!config) throw new Error("SMS is not configured.");
  const body = new URLSearchParams({ username: config.username, to, message, bulkSMSMode: "1" });
  if (config.sender) body.set("from", config.sender);
  const response = await fetch(config.endpoint, { method: "POST", headers: { apiKey: config.key, Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" }, body, signal: AbortSignal.timeout(10000) });
  const data = await response.json();
  const recipient = data.SMSMessageData?.Recipients?.[0];
  if (!response.ok || Number(recipient?.statusCode) !== 101 || !recipient?.messageId) throw new Error("SMS provider did not accept the message.");
  return String(recipient.messageId);
}
export async function notifyOrderSms(reference: string, event: "created" | "status", expectedVersion?: number) {
  const config = smsConfig();
  if (!config) return "SMS not configured; no message sent.";
  const db = productDatabase(true);
  let key: string | undefined;
  try {
    const { data, error } = await db.from("store_orders").select("*").eq("reference", reference).single();
    if (error || !data) throw new Error("Order unavailable");
    const order = data as StoreOrder;
    if (event === "status" && order.version !== expectedVersion) return "SMS skipped because the order changed again.";
    const message = orderSms(order, event);
    if (!message) return "No SMS required for this status.";
    const phone = smsPhone(order.address.phone, order.address.country);
    key = `${config.mode}:${order.id}:${event === "created" ? "created" : order.version}`;
    const claim = await db.from("store_sms_notifications").insert({ event_key: key, order_id: order.id, environment: config.mode, status: "sending" });
    if (claim.error?.code === "23505") return "SMS already attempted for this update.";
    if (claim.error) { key = undefined; throw new Error("SMS log unavailable"); }
    const id = await sendSms(phone, `${config.mode === "sandbox" ? "[TEST] " : ""}${message}`);
    const saved = await db.from("store_sms_notifications").update({ status: "accepted", provider_message_id: id, updated_at: new Date().toISOString() }).eq("event_key", key);
    if (saved.error) return "SMS accepted; log update pending. Do not resend.";
    await db.from("store_activity").insert({ event: `SMS ${config.mode} accepted for ${reference} (${event})` });
    return config.mode === "sandbox" ? "Test SMS accepted by the Africa's Talking simulator." : "SMS accepted by Africa's Talking.";
  } catch {
    if (key) await db.from("store_sms_notifications").update({ status: "failed", updated_at: new Date().toISOString() }).eq("event_key", key);
    await db.from("store_activity").insert({ event: `SMS ${config.mode} failed or unconfirmed for ${reference}; check provider before resending.` });
    return "Order saved, but SMS failed or is unconfirmed. Check the provider log before resending.";
  }
}
