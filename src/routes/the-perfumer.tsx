import { createFileRoute } from "@tanstack/react-router";
import { PerfumerPage } from "@/components/site/Discover";

export const Route = createFileRoute("/the-perfumer")({
  head: () => ({
    meta: [
      { title: "The Perfumer — VOIX" },
      { name: "description", content: "The Perfumer at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:title", content: "The Perfumer — VOIX" },
      { property: "og:description", content: "The Perfumer at VOIX, the niche fragrance house from Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PerfumerPage,
});
