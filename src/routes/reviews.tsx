import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/reviews")({
  head: () => ({
    meta: [
      { title: "Leave a Review — VOIX" },
      { name: "description", content: "Leave a Review at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:title", content: "Leave a Review — VOIX" },
      { property: "og:description", content: "Leave a Review at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <PlaceholderPage title="Leave a Review" />,
});
