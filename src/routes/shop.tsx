import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title: "Shop All Fragrance — VOIX" },
      { name: "description", content: "Shop All Fragrance at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:title", content: "Shop All Fragrance — VOIX" },
      { property: "og:description", content: "Shop All Fragrance at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <PlaceholderPage title="Shop All Fragrance" />,
});
