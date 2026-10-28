import { afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
vi.mock("../products/store.server", () => ({ productDatabase: vi.fn() }));
import { paystackTestReady, paystackTestMatches, paystackWebhook } from "./paystack.server";
afterEach(() => vi.unstubAllEnvs());
describe("Paystack test-only payments", () => {
  it("requires a test key and public URL and rejects live keys", () => {
    vi.stubEnv("STORE_PUBLIC_URL", "https://voix.test");
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_live_example");
    expect(paystackTestReady()).toBe(false);
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_example");
    expect(paystackTestReady()).toBe(true);
    vi.stubEnv("STORE_PUBLIC_URL", "");
    expect(paystackTestReady()).toBe(false);
  });
  it("checks test domain, exact minor-unit amount, currency, reference and success", () => {
    const order = { reference: "VX123", total: 120.50, shipping: 0 };
    const payment = { domain: "test", reference: "VX123", status: "success", currency: "GHS", amount: 12050 };
    expect(paystackTestMatches(payment, order)).toBe(true);
    for (const bad of [{domain:"live"}, {reference:"other"}, {status:"failed"}, {currency:"USD"}, {amount:120.50}, {amount:12051}]) expect(paystackTestMatches({...payment,...bad},order)).toBe(false);
    expect(paystackTestMatches(payment,{...order,shipping:null})).toBe(false);
  });
  it("rejects forged webhook signatures and acknowledges signed unrelated events", async () => {
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_example");
    vi.stubEnv("STORE_PUBLIC_URL", "https://voix.test");
    const body = JSON.stringify({event:"unrelated"});
    expect((await paystackWebhook(new Request("https://voix.test", {method:"POST",body}))).status).toBe(401);
    const signature=createHmac("sha512","sk_test_example").update(body).digest("hex");
    expect((await paystackWebhook(new Request("https://voix.test", {method:"POST",body,headers:{"x-paystack-signature":signature}}))).status).toBe(200);
    expect((await paystackWebhook(new Request("https://voix.test", {method:"POST",body:body+" ",headers:{"x-paystack-signature":signature}}))).status).toBe(401);
  });
});
