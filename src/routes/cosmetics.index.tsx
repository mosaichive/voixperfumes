import { createFileRoute } from "@tanstack/react-router";
import { CosmeticsPage, cosmeticsMeta } from "@/components/site/Cosmetics";
export const Route = createFileRoute("/cosmetics/")({
  head: () => cosmeticsMeta("Women's Cosmetics"),
  component: () => <CosmeticsPage />,
});
