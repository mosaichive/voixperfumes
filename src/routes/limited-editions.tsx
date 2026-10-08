import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/components/site/CollectionPage";
import { catalog, byTag } from "@/components/site/catalog";

export const Route = createFileRoute("/limited-editions")({
  head: () => ({
    meta: [
      { title: "Limited Editions — VOIX" },
      { name: "description", content: "Limited Editions at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:title", content: "Limited Editions — VOIX" },
      { property: "og:description", content: "Limited Editions at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <CollectionPage title="Limited Editions" products={byTag("Limited Editions")} />,
});
