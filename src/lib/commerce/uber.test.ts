import { afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
vi.mock("../products/store.server", () => ({ productDatabase: vi.fn() }));
import { productDatabase } from "../products/store.server";
import { createDeliveryForOrder, uberConfig, uberWebhook, quote } from "./uber.server";
import { deliveryTrackingUrl, eligibleForUberDispatch, usableUberQuote, requireSupportedOrderDelivery } from "./delivery";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.clearAllMocks(); });
describe("Uber delivery safety", () => {
  it("does not request quotes until the provider fee contract is validated", async () => {
    vi.stubEnv("UBER_DIRECT_QUOTES_ENABLED", "");
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    await expect(quote({ address: "Ontario Street", city: "Accra", region: "Greater Accra", country: "Ghana", phone: "+233544909011" })).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
    expect(productDatabase).not.toHaveBeenCalled();
  });
  it("rejects Uber order submission until the quote is saved atomically", () => {
    expect(() => requireSupportedOrderDelivery("uber")).toThrow();
    expect(() => requireSupportedOrderDelivery("standard")).not.toThrow();
  });
  it("accepts only unexpired Ghana currency quotes with a real nonnegative fee", () => {
    const now = Date.parse("2026-11-05T00:00:00Z");
    const q = { id: "dqt_fixture", fee: 32.5, currency: "GHS", expires: "2026-11-05T00:05:00Z", eta: null, minutes: null };
    expect(usableUberQuote(q, now)).toBe(true);
    for (const change of [{ expires: null }, { expires: "invalid" }, { expires: "2026-11-05T00:00:00Z" }, { fee: -1 }, { fee: NaN }, { currency: "USD" }, { id: "" }])
      expect(usableUberQuote({ ...q, ...change }, now)).toBe(false);
    expect(usableUberQuote(null, now)).toBe(false);
  });
  it("never dispatches unpaid, cancelled or already-booked orders", () => {
    const order = { payment_status: "Paid", status: "Processing", delivery_method: "uber" };
    expect(eligibleForUberDispatch(order)).toBe(true);
    for (const change of [{ payment_status: "Unpaid" }, { payment_status: "Refunded" }, { status: "Cancelled" }, { uber_delivery_id: "del_existing" }, { delivery_method: "standard" }])
      expect(eligibleForUberDispatch({ ...order, ...change })).toBe(false);
  });
  it("does not book couriers until dispatch is explicitly enabled", async () => {
    vi.stubEnv("UBER_DIRECT_DISPATCH_ENABLED", "");
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    await createDeliveryForOrder("VX0000000000000001");
    expect(fetch).not.toHaveBeenCalled();
    expect(productDatabase).not.toHaveBeenCalled();
  });
  it("defaults to sandbox instead of silently activating production", () => {
    vi.stubEnv("UBER_DIRECT_CLIENT_ID", "fixture"); vi.stubEnv("UBER_DIRECT_CLIENT_SECRET", "fixture"); vi.stubEnv("UBER_DIRECT_CUSTOMER_ID", "fixture"); vi.stubEnv("UBER_DIRECT_MODE", "");
    expect(uberConfig()?.mode).toBe("sandbox");
    vi.stubEnv("UBER_DIRECT_MODE", "production"); expect(uberConfig()?.mode).toBe("production");
  });
  it("rejects missing or invalid webhook signatures without writing", async () => {
    vi.stubEnv("UBER_DIRECT_WEBHOOK_SECRET", "fixture-signing-key");
    const response = await uberWebhook(new Request("https://voix.test/api/public/uber-webhook", { method: "POST", body: "{}", headers: { "x-uber-signature": "bad" } }));
    expect(response.status).toBe(401); expect(productDatabase).not.toHaveBeenCalled();
  });
  it("rejects signed events missing delivery identity", async () => {
    vi.stubEnv("UBER_DIRECT_WEBHOOK_SECRET", "fixture-signing-key");
    const body = JSON.stringify({ data: { status: "delivered" } });
    const response = await uberWebhook(new Request("https://voix.test/api/public/uber-webhook", { method: "POST", body, headers: { "x-uber-signature": createHmac("sha256", "fixture-signing-key").update(body).digest("hex") } }));
    expect(response.status).toBe(400); expect(productDatabase).not.toHaveBeenCalled();
  });
  it("updates only the delivery identified by a signed event", async () => {
    vi.stubEnv("UBER_DIRECT_WEBHOOK_SECRET", "fixture-signing-key");
    const eq = vi.fn().mockResolvedValue({ error: null }); const update = vi.fn(() => ({ eq }));
    vi.mocked(productDatabase).mockReturnValue({ from: () => ({ update }) } as any);
    const body = JSON.stringify({ data: { id: "del_123", status: "delivered", tracking_url: "https://www.uber.com/track/123" } });
    const response = await uberWebhook(new Request("https://voix.test/api/public/uber-webhook", { method: "POST", body, headers: { "x-uber-signature": createHmac("sha256", "fixture-signing-key").update(body).digest("hex") } }));
    expect(response.status).toBe(200); expect(eq).toHaveBeenCalledWith("uber_delivery_id", "del_123"); expect(update).toHaveBeenCalledWith(expect.objectContaining({ uber_status: "delivered" }));
  });
  it("blocks script, non-HTTPS and credential-bearing tracking links", () => {
    expect(deliveryTrackingUrl("https://www.uber.com/track/123")).toBe("https://www.uber.com/track/123");
    for (const url of ["javascript:alert(1)", "http://example.com", "https://user:pass@example.com", "not a url"])
      expect(deliveryTrackingUrl(url)).toBeNull();
  });
});