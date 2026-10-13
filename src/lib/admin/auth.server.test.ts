import { beforeEach, describe, expect, it, vi } from "vitest";
import { scryptSync } from "node:crypto";
vi.mock("../commerce/store.server", () => ({ throttle: vi.fn().mockResolvedValue(undefined) }));
const mocks = vi.hoisted(() => ({ data: {} as Record<string,string>, update: vi.fn(), clear: vi.fn(), origin: "https://voix.test" }));
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: () => mocks.origin, getRequestUrl: () => new URL("https://voix.test/admin"), setResponseHeader: vi.fn(), useSession: async () => ({ data: mocks.data, update: mocks.update, clear: mocks.clear }) }));
beforeEach(() => { vi.resetModules(); mocks.data = {}; mocks.origin = "https://voix.test"; vi.clearAllMocks(); process.env["ADMIN_EMAIL"] = "admin@example.com"; process.env["ADMIN_PASSWORD_HASH"] = `test-salt:${scryptSync("test-only-password", "test-salt", 64).toString("hex")}`; process.env["ADMIN_SESSION_SECRET"] = "test-only-session-secret-32-characters-long"; });
describe("admin authentication", () => {
 it("rejects incorrect passwords without issuing a session", async () => { const { authenticate } = await import("./auth.server"); expect((await authenticate("admin@example.com", "wrong")).ok).toBe(false); expect(mocks.update).not.toHaveBeenCalled(); });
 it("issues the configured administrator session after validation", async () => { const { authenticate } = await import("./auth.server"); expect((await authenticate("admin@example.com", "test-only-password")).ok).toBe(true); expect(mocks.clear).toHaveBeenCalled(); expect(mocks.update).toHaveBeenCalledWith({email:"admin@example.com",role:"super-admin"}); });
 it("rejects cross-origin login requests", async () => { mocks.origin = "https://untrusted.test"; const { authenticate } = await import("./auth.server"); await expect(authenticate("admin@example.com", "test-only-password")).rejects.toThrow("origin"); });
 it("fails closed without configuration or a valid admin identity", async () => { const { currentAdmin } = await import("./auth.server"); expect((await currentAdmin()).user).toBeNull(); mocks.data = { email: "someone@example.com", role: "super-admin" }; expect((await currentAdmin()).user).toBeNull(); delete process.env["ADMIN_SESSION_SECRET"]; expect(await currentAdmin()).toEqual({user:null,configured:false}); });
 it("throttles repeated failed attempts", async () => { const { authenticate } = await import("./auth.server"); for(let i=0;i<8;i++) await authenticate("admin@example.com","wrong"); expect((await authenticate("admin@example.com","wrong")).error).toContain("Too many attempts"); });
});
