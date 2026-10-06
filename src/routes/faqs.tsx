import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/faqs")({
  head: () => ({
    meta: [
      { title: "Faqs — VOIX" },
      { name: "description", content: "Faqs at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:title", content: "Faqs — VOIX" },
      { property: "og:description", content: "Faqs at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <PlaceholderPage title="Faqs" />,
});
