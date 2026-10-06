import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/scent-finder")({
  head: () => ({
    meta: [
      { title: "Scent Finder — VOIX" },
      { name: "description", content: "Scent Finder at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:title", content: "Scent Finder — VOIX" },
      { property: "og:description", content: "Scent Finder at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <PlaceholderPage title="Scent Finder" />,
});
