import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/men")({
  head: () => ({
    meta: [
      { title: "For Him — VOIX" },
      { name: "description", content: "For Him at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:title", content: "For Him — VOIX" },
      { property: "og:description", content: "For Him at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <PlaceholderPage title="For Him" />,
});
