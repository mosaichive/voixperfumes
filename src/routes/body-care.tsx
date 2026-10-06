import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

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
  component: () => <PlaceholderPage title="Body Care" />,
});
