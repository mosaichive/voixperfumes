import { createFileRoute } from "@tanstack/react-router";
import { AnnouncementBar, Navbar, Footer, ChatButton } from "@/components/site/Chrome";
import { CollectionHero, EditorialStrip } from "@/components/site/Collection";
import { img } from "@/components/site/data";
import hero from "@/assets/women-hero.jpg";


import { LiveCollectionGrid } from "@/components/site/LiveCollectionGrid";

export const Route = createFileRoute("/women")({
  head: () => ({
    meta: [
      { title: "Women's Fragrances — VOIX" },
      { name: "description", content: "Shop VOIX perfumes for her: Scent of A Queen, The Empress and Take Me To Paris, hand-blended in Accra." },
      { property: "og:title", content: "Women's Fragrances — VOIX" },
      { property: "og:description", content: "Niche perfumes for her, hand-blended in small batches in Accra, Ghana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WomenPage,
});

function WomenPage() {
  return (
    <>
      <AnnouncementBar message="✦ Award-winning perfumery" />
      <Navbar activeParent="Fragrance" />
      <main>
        <CollectionHero title="Women" image={hero} />
        <LiveCollectionGrid category="Women" />
        <EditorialStrip images={[{ src: img.e1, grow: 1.1 }, { src: img.e3, grow: 0.9 }, { src: img.e2, grow: 1.2 }, { src: img.e4, grow: 0.9 }, { src: img.man, grow: 1 }]} />
      </main>
      <Footer />
      <ChatButton />
    </>
  );
}
