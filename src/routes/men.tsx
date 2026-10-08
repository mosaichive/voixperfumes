import { createFileRoute } from "@tanstack/react-router";
import { AnnouncementBar, Navbar, Footer, ChatButton } from "@/components/site/Chrome";
import { CollectionHero, EditorialStrip } from "@/components/site/Collection";
import { img } from "@/components/site/data";
import hero from "@/assets/men-hero.jpg";


import { LiveCollectionGrid } from "@/components/site/LiveCollectionGrid";

export const Route = createFileRoute("/men")({
  head: () => ({
    meta: [
      { title: "Men's Fragrances — VOIX" },
      { name: "description", content: "Shop VOIX perfumes for him: Black Excellence, The Apex, The Beast and more, hand-blended in Accra." },
      { property: "og:title", content: "Men's Fragrances — VOIX" },
      { property: "og:description", content: "Niche perfumes for him, hand-blended in small batches in Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MenPage,
});

function MenPage() {
  return (
    <>
      <AnnouncementBar message="✦ Award-winning perfumery" />
      <Navbar activeParent="Fragrance" />
      <main>
        <CollectionHero title="Men" image={hero} />
        <LiveCollectionGrid category="Men" />
        <EditorialStrip images={[{ src: img.man, grow: 1.1 }, { src: img.e3, grow: 0.9 }, { src: img.e2, grow: 1.2 }, { src: img.e4, grow: 0.9 }, { src: img.p2, grow: 1 }]} />
      </main>
      <Footer />
      <ChatButton />
    </>
  );
}
