import { ScrollMotion } from "@/components/site/ScrollMotion";
import { createFileRoute } from "@tanstack/react-router";
import { AnnouncementBar, Navbar, Strip, NewsletterModal, ChatButton, Footer } from "@/components/site/Chrome";
import { Hero, ScentFinder, ProductSection, Recognition, Discovery, Testimonials, Mission, Heritage, FinalCTA } from "@/components/site/Sections";
import { img, stripA, stripB, stripC } from "@/components/site/data";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "preload", as: "image", href: img.hero, fetchPriority: "high" }],
    meta: [
      { title: "VOIX — Perfumes & Room Diffusers" },
      { name: "description", content: "Explore VOIX perfumes and room diffusers. Discover personal fragrance, home fragrance, diffuser refills and sets from our fragrance house in Accra." },
      { property: "og:title", content: "VOIX — Perfumes & Room Diffusers" },
      { property: "og:description", content: "Perfumes for your signature scent. Room diffusers for your home. Explore the world of VOIX." },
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
        <FinalCTA />
        <Strip images={stripC} expandable h="h-[360px] md:h-[420px]" />
      </ScrollMotion>
      <Footer />
      <NewsletterModal />
      <ChatButton />
    </>
  );
}
