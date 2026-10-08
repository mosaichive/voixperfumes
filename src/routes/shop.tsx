import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/components/site/CollectionPage";
import { catalog, byTag } from "@/components/site/catalog";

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
  component: () => <CollectionPage title="Discover Your Signature" cta="Explore fragrances" products={catalog} showCategoryFilter />,
});
