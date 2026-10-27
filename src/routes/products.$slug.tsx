import { createFileRoute, notFound } from "@tanstack/react-router";
import { getProduct } from "@/lib/products/api";
import { ProductDetailPage } from "@/components/site/ProductDetailPage";
export const Route = createFileRoute("/products/$slug")({
  loader: async ({ params }) => {
    const product = await getProduct({ data: { slug: params.slug } });
    if (!product) throw notFound();
    return product;
  },
  head: ({ loaderData: p }) => ({
    meta: [
      { title: p ? `${p.name} — VOIX` : "Product — VOIX" },
      {
        name: "description",
        content:
          p?.short_tagline ||
          p?.description.slice(0, 160) ||
          "Discover fragrance and room diffusers by VOIX.",
      },
      { property: "og:title", content: p ? `${p.name} — VOIX` : "VOIX" },
      {
        property: "og:description",
        content: p?.short_tagline || p?.description.slice(0, 160) || "Your Scent, Your Voice.",
      },
      ...(p ? [{ property: "og:image", content: p.primary_image_url }] : []),
    ],
    links: p ? [{ rel: "preload", as: "image", href: p.primary_image_url }] : [],
  }),
  component: () => {
    const p = Route.useLoaderData();
    return <ProductDetailPage slug={p.slug} initialProduct={p} />;
  },
});
