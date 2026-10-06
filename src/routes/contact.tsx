import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — VOIX" },
      { name: "description", content: "Contact at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:title", content: "Contact — VOIX" },
      { property: "og:description", content: "Contact at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <PlaceholderPage title="Contact" />,
});
