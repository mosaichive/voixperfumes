import { createFileRoute, notFound } from "@tanstack/react-router";
import { CosmeticsPage, cosmeticsPages, cosmeticsMeta } from "@/components/site/Cosmetics";
export const Route = createFileRoute("/cosmetics/$category")({
  beforeLoad: ({ params }) => {
    if (!Object.hasOwn(cosmeticsPages, params.category)) throw notFound();
  },
  head: ({ params }) => cosmeticsMeta(cosmeticsPages[params.category] || "Cosmetics"),
  component: () => {
    const { category } = Route.useParams();
    return <CosmeticsPage category={category} />;
  },
});
