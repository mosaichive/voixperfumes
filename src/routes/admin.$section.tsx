import { createFileRoute } from "@tanstack/react-router";
import { ManagementPage } from "@/components/admin/ManagementPage";
import { LiveProducts } from "@/components/admin/LiveProducts";
import { TestimonyManager } from "@/components/admin/TestimonyManager";
export const Route = createFileRoute("/admin/$section")({
  head: () => ({ meta: [{ title: "VOIX — Store Administration" }, { name: "description", content: "Manage the VOIX store and homepage content." }, { property: "og:title", content: "VOIX — Store Administration" }, { property: "og:description", content: "VOIX private store administration." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  validateSearch: (search: Record<string, unknown>): { q?: string } => ({ q: typeof search["q"] === "string" ? search["q"] : "" }),
  component: () => { const { section } = Route.useParams(); const { q } = Route.useSearch(); return section === "testimonies" ? <TestimonyManager /> : section === "products" ? <LiveProducts key={q} initialQuery={q ?? ""} /> : <ManagementPage key={`${section}-${q}`} section={section} initialQuery={q ?? ""} />; },
});
