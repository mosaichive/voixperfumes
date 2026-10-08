import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/components/site/CollectionPage";
import { catalog, byTag } from "@/components/site/catalog";

export const Route = createFileRoute("/body-care")({
  head: () => ({
    meta: [
      { title: "Body Care — VOIX" },
      { name: "description", content: "Body Care at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:title", content: "Body Care — VOIX" },
      { property: "og:description", content: "Body Care at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <CollectionPage title="Body Care" products={byTag("Body Care")} />,
});
