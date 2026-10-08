import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/components/site/CollectionPage";
import { catalog, byTag } from "@/components/site/catalog";

export const Route = createFileRoute("/unisex")({
  head: () => ({
    meta: [
      { title: "Unisex — VOIX" },
      { name: "description", content: "Unisex at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:title", content: "Unisex — VOIX" },
      { property: "og:description", content: "Unisex at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <CollectionPage title="Unisex" products={byTag("Unisex")} />,
});
