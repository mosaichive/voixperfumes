import { createFileRoute } from "@tanstack/react-router";
import { AnnouncementBar, Navbar, Footer, ChatButton } from "@/components/site/Chrome";
import { CollectionHero, CollectionGrid, EditorialStrip, type CollectionProduct } from "@/components/site/Collection";
import { img } from "@/components/site/data";
import hero from "@/assets/women-hero.jpg";
import queen from "@/assets/queen.jpg";
import empress from "@/assets/empress.jpg";
import paris from "@/assets/paris.jpg";

const products: CollectionProduct[] = [
  { name: "Scent of A Queen", category: "Women", badge: "Pour Femme Icon", min: 650, max: 1450, rating: 5, reviews: 21, image: queen, alt: img.e1, soldOut: true, added: 1 },
  { name: "The Empress", category: "Women", badge: "Pour Femme", min: 1650, rating: 5, reviews: 5, image: empress, alt: img.e2, added: 3 },
  { name: "Take Me To Paris", category: "Women", badge: "Gourmand Favourite", min: 1650, rating: 5, reviews: 7, image: paris, alt: img.e4, added: 2 },
];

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
        <CollectionGrid products={products} floor={300} ceil={6550} />
        <EditorialStrip images={[{ src: img.e1, grow: 1.1 }, { src: img.e3, grow: 0.9 }, { src: img.e2, grow: 1.2 }, { src: img.e4, grow: 0.9 }, { src: img.man, grow: 1 }]} />
      </main>
      <Footer />
      <ChatButton />
    </>
  );
}
