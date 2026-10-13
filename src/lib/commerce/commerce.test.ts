import { describe, it, expect, vi } from "vitest";
import {
  discountAmount,
  salesMetrics,
  entrySchema,
  orderSchema,
  type StoreEntry,
  type StoreOrder,
} from "./model";
vi.mock("../products/store.server", () => ({ productDatabase: vi.fn() }));
import { verifiedPaymentMatches, webhook } from "./payments.server";
const offer = {
  status: "Active",
  data: { type: "percent", value: 10, minimum: 100, expires: "2026-12-31" },
} as StoreEntry;
describe("live commerce rules", () => {
  it("checks discount eligibility and caps fixed discounts at subtotal", () => {
    expect(discountAmount(offer, 200, new Date("2026-10-12"))).toBe(20);
    expect(() => discountAmount(offer, 50)).toThrow();
    expect(() => discountAmount({ ...offer, status: "Paused" }, 200)).toThrow();
    expect(() => discountAmount(offer, 200, new Date("2027-01-01"))).toThrow();
    expect(discountAmount({ ...offer, data: { type: "fixed", value: 500 } }, 100)).toBe(100);
  });
  it("rejects invalid coupons and publication paths", () => {
    expect(
      entrySchema.safeParse({
        section: "discounts",
        name: "OFF",
        detail: "",
        status: "Active",
        data: { type: "percent", value: 101 },
      }).success,
    ).toBe(false);
    expect(
      entrySchema.safeParse({
        section: "pages",
        name: "Title",
        detail: "Text",
        status: "Published",
        data: { slug: "../admin" },
      }).success,
    ).toBe(false);
  });
  it("reports only paid noncancelled revenue within the selected period", () => {
    const base = {
      created_at: "2026-10-12T10:00:00Z",
      status: "Processing",
      payment_status: "Paid",
      total: 120,
      email: "person@example.com",
    };
    const orders = [
      base,
      { ...base, payment_status: "Unpaid", total: 999 },
      { ...base, payment_status: "Refunded" },
      { ...base, status: "Cancelled" },
      { ...base, created_at: "2025-01-01T00:00:00Z" },
    ] as StoreOrder[];
    const stats = salesMetrics(orders, "Last 7 Days", new Date("2026-10-12"));
    expect(stats.revenue).toBe(120);
    expect(stats.orders).toBe(4);
    expect(stats.average).toBe(120);
    expect(stats.sales.reduce((s, d) => s + d.revenue, 0)).toBe(120);
  });
  it("verifies currency, reference, exact amount and status rather than trusting redirects", () => {
    const order = { reference: "VXABC", total: 120, shipping: 0 };
    const transaction = { status: "successful", currency: "GHS", amount: 120, tx_ref: "VXABC" };
    expect(verifiedPaymentMatches(transaction, order)).toBe(true);
    for (const bad of [
      { amount: 119 },
      { currency: "USD" },
      { status: "pending" },
      { tx_ref: "OTHER" },
    ])
      expect(verifiedPaymentMatches({ ...transaction, ...bad }, order)).toBe(false);
    expect(verifiedPaymentMatches(transaction, { ...order, shipping: null })).toBe(false);
  });
  it("rejects unsigned webhook requests", async () => {
    delete process.env["FLUTTERWAVE_SECRET_HASH"];
    expect(
      (
        await webhook(
          new Request("https://voix.test/api/flutterwave/webhook", { method: "POST", body: "{}" }),
        )
      ).status,
    ).toBe(401);
  });
  it("rejects invalid checkout quantities and missing identity", () => {
    expect(orderSchema.safeParse({ email: "bad", items: [{ quantity: 0 }] }).success).toBe(false);
  });
});
