import { createFileRoute } from "@tanstack/react-router";
import { TrackOrderPage } from "@/components/site/Discover";

export const Route = createFileRoute("/track-order")({
  head: () => ({
    meta: [
      { title: "Track Your Order — VOIX" },
      { name: "description", content: "Track Your Order at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:title", content: "Track Your Order — VOIX" },
      { property: "og:description", content: "Track Your Order at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TrackOrderPage,
});
