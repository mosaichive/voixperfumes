import { z } from "zod";

export type CheckoutUberQuote = { id: string; fee: number; currency: string; expires: string | null; eta: string | null; minutes: number | null };

export function usableUberQuote(quote: CheckoutUberQuote | null, now = Date.now()) {
  return Boolean(quote && quote.id && quote.currency === "GHS" && Number.isFinite(quote.fee) && quote.fee >= 0 && quote.expires && Date.parse(quote.expires) > now);
}

export function requireSupportedOrderDelivery(delivery: "standard" | "uber") {
  if (delivery === "uber") throw new Error("Uber ordering is not available yet. Choose Standard Delivery or Pickup.");
}

// Never let a provider-supplied tracking URL execute script or leave HTTPS.
export function deliveryTrackingUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export const deliveryEventSchema = z.object({
  kind: z.string().max(80).optional(),
  event_id: z.string().min(1).max(160).optional(),
  delivery_id: z.string().min(1).max(160).optional(),
  status: z.string().min(1).max(80).optional(),
  data: z.object({
    id: z.string().min(1).max(160),
    status: z.string().min(1).max(80),
    tracking_url: z.string().max(2000).optional().nullable(),
    dropoff_eta: z.string().datetime({ offset: true }).optional().nullable(),
    updated: z.string().datetime({ offset: true }).optional(),
  }).optional(),
}).refine(v => Boolean((v.delivery_id ?? v.data?.id) && (v.status ?? v.data?.status)), "Missing delivery status");

export function eligibleForUberDispatch(order: { payment_status: string; status: string; delivery_method: string; uber_delivery_id?: string | null }) {
  return order.payment_status === "Paid" && !["Cancelled", "Completed"].includes(order.status) && order.delivery_method === "uber" && !order.uber_delivery_id;
}