import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
export const getAdminSession = createServerFn({ method: "GET" }).handler(async () => {
  const { currentAdmin } = await import("./auth.server");
  return currentAdmin();
});
export const loginAdmin = createServerFn({ method: "POST" }).inputValidator(z.object({ email: z.string().email().max(254), password: z.string().min(1).max(256) })).handler(async ({ data }) => {
  const { authenticate } = await import("./auth.server");
  return authenticate(data.email, data.password);
});
export const logoutAdmin = createServerFn({ method: "POST" }).handler(async () => {
  const { signOut } = await import("./auth.server");
  return signOut();
});
