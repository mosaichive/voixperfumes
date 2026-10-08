import { ScrollMotion } from "@/components/site/ScrollMotion";
import { createFileRoute } from "@tanstack/react-router";
import { AnnouncementBar, Navbar, Strip, NewsletterModal, ChatButton, Footer } from "@/components/site/Chrome";
import { Hero, ScentFinder, ProductSection, Recognition, Discovery, Testimonials, Mission, Heritage, Perfumer, Foundation, FinalCTA } from "@/components/site/Sections";
import { img, stripA, stripB, stripC } from "@/components/site/data";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "preload", as: "image", href: img.hero, fetchPriority: "high" }],
    meta: [
      { title: "VOIX — Niche Fragrance House, Accra" },
      { name: "description", content: "Ghana’s first niche fragrance house. Hand-blended perfumes crafted in small batches in Accra, shipped worldwide." },
      { property: "og:title", content: "VOIX — Niche Fragrance House, Accra" },
      { property: "og:description", content: "Hand-blended niche perfumes from Accra, acclaimed across continents." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <ScrollMotion>
        <Hero />
        <Strip images={stripA} />
        <ScentFinder />
        <ProductSection />
        <Recognition />
        <Strip images={stripB} speed={50} />
        <Discovery />
        <Testimonials />
        <Mission />
        <Heritage />
        <Perfumer />
        <Foundation />
        <FinalCTA />
        <Strip images={stripC} expandable h="h-[360px] md:h-[420px]" />
      </ScrollMotion>
      <Footer />
      <NewsletterModal />
      <ChatButton />
    </>
  );
}
