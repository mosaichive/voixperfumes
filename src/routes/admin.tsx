import { createFileRoute, Outlet } from "@tanstack/react-router";
import { getAdminSession } from "@/lib/admin/auth";
import { AdminGate } from "@/components/admin/AdminShell";
export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Super Admin — VOIX" }, { name: "robots", content: "noindex, nofollow" }] }),
  beforeLoad: async () => ({ adminSession: await getAdminSession() }),
  component: () => { const { adminSession } = Route.useRouteContext(); return <AdminGate session={adminSession}><Outlet /></AdminGate>; },
});
