import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/collections")({
  head: () => ({
    meta: [
      { title: "Collections — VOIX" },
      { name: "description", content: "Collections at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:title", content: "Collections — VOIX" },
      { property: "og:description", content: "Collections at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <PlaceholderPage title="Collections" />,
});
