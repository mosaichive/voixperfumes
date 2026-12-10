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
  // Admin authentication must remain available while commerce migrations are
  // being moved between Supabase projects. Rate limiting is handled by the
  // platform for this single-account login and must not make auth dependent on
  // the storefront RPC schema.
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

export async function requireAdminWrite() {
  sameOrigin();
  if (!(await currentAdmin()).user) throw new Error("Please sign in as Super Admin.");
}
