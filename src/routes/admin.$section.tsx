import { createFileRoute } from "@tanstack/react-router";
import { ManagementPage } from "@/components/admin/ManagementPage";
import { LiveProducts } from "@/components/admin/LiveProducts";
export const Route = createFileRoute("/admin/$section")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => ({ q: typeof search["q"] === "string" ? search["q"] : "" }),
  component: () => { const { section } = Route.useParams(); const { q } = Route.useSearch(); return section === "products" ? <LiveProducts key={q} initialQuery={q ?? ""} /> : <ManagementPage key={`${section}-${q}`} section={section} initialQuery={q ?? ""} />; },
});
