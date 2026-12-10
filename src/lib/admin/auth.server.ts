import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getRequestHeader, getRequestUrl, useSession, setResponseHeader } from "@tanstack/react-start/server";

const derive = promisify(scrypt);
const attempts = new Map<string, { count: number; until: number }>();
const configured = () => Boolean(process.env["ADMIN_EMAIL"] && process.env["ADMIN_PASSWORD_HASH"] && (process.env["ADMIN_SESSION_SECRET"]?.length ?? 0) >= 32);
async function session() {
  setResponseHeader("Cache-Control", "no-store");
  if (!configured()) throw new Error("Admin access is not configured.");
  return useSession<{ email: string; role: string }>({
    name: "voix-admin", password: process.env["ADMIN_SESSION_SECRET"]!, maxAge: 60 * 60 * 8,
    sessionHeader: false,
    cookie: { httpOnly: true, secure: process.env["NODE_ENV"] === "production", sameSite: "strict", path: "/" },
  });
}
export async function currentAdmin() {
  if (!configured()) return { user: null, configured: false };
  const { data } = await session();
  return { user: data.role === "super-admin" && data.email === process.env["ADMIN_EMAIL"] ? { email: data.email, role: "Super Admin" } : null, configured: true };
}
function sameOrigin() {
  const origin = getRequestHeader("origin");
  if (!origin || origin !== getRequestUrl().origin) throw new Error("Invalid request origin.");
}
export async function authenticate(email: string, password: string) {
  sameOrigin();
  if (!configured()) return { ok: false, error: "Admin access has not been configured." };
  await (await import("../commerce/store.server")).throttle("admin-login",8,900);
  // A single-account, per-process throttle. Deploy behind platform rate limiting for multi-instance protection.
  const key = "admin";
  const now = Date.now();
  const record = attempts.get(key);
  if (record && record.until > now && record.count >= 8) return { ok: false, error: "Too many attempts. Try again in 15 minutes." };
  const next = record && record.until > now ? record : { count: 0, until: now + 15 * 60_000 };
  next.count += 1; attempts.set(key, next);
  const [salt, hex] = process.env["ADMIN_PASSWORD_HASH"]!.split(":");
  const expected = Buffer.from(hex ?? "", "hex");
  const actual = await derive(password, salt ?? "", 64) as Buffer;
  const valid = expected.length === actual.length && timingSafeEqual(expected, actual);
  if (!valid || email.toLowerCase().trim() !== process.env["ADMIN_EMAIL"]!.toLowerCase()) return { ok: false, error: "Email or password is incorrect." };
  attempts.delete(key);
  const state = await session();
  await state.clear();
  await state.update({ email: process.env["ADMIN_EMAIL"]!, role: "super-admin" });
  return { ok: true, error: "" };
}
export async function signOut() { sameOrigin(); await (await session()).clear(); return { ok: true }; }

export async function requestPasswordReset(email: string) {
  sameOrigin();
  const configuredEmail = process.env["ADMIN_EMAIL"]?.toLowerCase().trim();
  if (configuredEmail && email.toLowerCase().trim() === configuredEmail && process.env["RESEND_API_KEY"] && process.env["RESEND_FROM_EMAIL"]) {
    const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${process.env["RESEND_API_KEY"]}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: process.env["RESEND_FROM_EMAIL"], to: [configuredEmail], subject: "VOIX admin password reset request", text: "A password reset was requested for your VOIX Super Admin account. Rotate ADMIN_PASSWORD_HASH in Vercel Production using a newly generated scrypt hash, then redeploy. This request does not reveal or change your password." }) });
    if (!response.ok) console.error("Admin reset email failed", response.status);
  }
  return { ok: true, message: "If that email belongs to the VOIX Super Admin account, reset instructions have been sent." };
}

export async function requireAdminWrite() {
  sameOrigin();
  if (!(await currentAdmin()).user) throw new Error("Please sign in as Super Admin.");
}
