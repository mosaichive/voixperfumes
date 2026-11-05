import { describe, expect, it } from "vitest";
import { quoteIsValid, uberConfig, uberReady, uberUnavailableMessage, webhookEventKey } from "./uber.server";

describe("Uber Direct safety gates", () => {
  it("is disabled and not ready by default", () => {
    const config = uberConfig({});
    expect(config.enabled).toBe(false);
    expect(uberReady(config)).toBe(false);
    expect(uberUnavailableMessage()).toContain("unavailable");
  });
  it("requires all credentials and an explicit enable flag", () => {
    const config = uberConfig({ UBER_DIRECT_ENABLED: "true", UBER_DIRECT_CLIENT_ID: "id", UBER_DIRECT_CLIENT_SECRET: "secret", UBER_DIRECT_CUSTOMER_ID: "customer" });
    expect(uberReady(config)).toBe(true);
  });
  it("rejects expired quotes and deduplicates webhook bodies", () => {
    expect(quoteIsValid({ expires_at: new Date(Date.now() - 1000).toISOString() })).toBe(false);
    expect(webhookEventKey({ id: "a", status: "pending" })).toBe(webhookEventKey({ id: "a", status: "pending" }));
  });
});
