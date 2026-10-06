import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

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
  component: () => <PlaceholderPage title="Unisex" />,
});
