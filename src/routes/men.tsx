import { createFileRoute } from "@tanstack/react-router";
import { AnnouncementBar, Navbar, Footer, ChatButton } from "@/components/site/Chrome";
import { CollectionHero, CollectionGrid, EditorialStrip, type CollectionProduct } from "@/components/site/Collection";
import { img } from "@/components/site/data";
import hero from "@/assets/men-hero.jpg";
import black from "@/assets/m-black.jpg";
import apex from "@/assets/m-apex.jpg";
import beast from "@/assets/m-beast.jpg";
import strong from "@/assets/m-strong.jpg";
import oud from "@/assets/m-oud.jpg";
import leather from "@/assets/m-leather.jpg";
import voyager from "@/assets/m-voyager.jpg";

const products: CollectionProduct[] = [
  { name: "Black Excellence", category: "Limited Editions · Men", badge: "Limited Edition", min: 6550, rating: 5, reviews: 17, image: black, alt: img.man, added: 5 },
  { name: "The Apex", category: "Men", badge: "The Pinnacle", min: 2900, rating: 5, reviews: 15, image: apex, alt: img.e2, added: 4 },
  { name: "The Beast", category: "New · Limited Editions · Men", badge: "New", min: 3000, rating: 5, reviews: 6, image: beast, alt: img.e4, added: 9 },
  { name: "Eau De Strong", category: "Limited Editions · Men", badge: "Limited Edition", min: 1300, rating: 5, reviews: 8, image: strong, alt: img.e3, added: 6 },
  { name: "Deeper Than Words", category: "Men", badge: "Oriental Woody", min: 550, max: 1550, rating: 5, reviews: 12, image: img.p1, alt: img.e1, added: 1 },
  { name: "Another Face of OUD Elixir", category: "Men", badge: "Signature Oud", min: 900, max: 1450, rating: 5, reviews: 4, image: oud, alt: img.e4, added: 3 },
  { name: "El Patron", category: "Men", badge: "Nightlife", min: 2050, rating: 5, reviews: 5, image: img.p2, alt: img.man, added: 7 },
  { name: "Leather To Excellence", category: "Men", badge: "Leather Signature", min: 1550, rating: 5, reviews: 13, image: leather, alt: img.e3, added: 2 },
  { name: "The Voyager", category: "Limited Editions · Men", badge: "Limited Edition", min: 2050, rating: 5, reviews: 5, image: voyager, alt: img.e2, added: 8 },
];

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
        <CollectionGrid products={products} floor={300} ceil={6550} />
        <EditorialStrip images={[{ src: img.man, grow: 1.1 }, { src: img.e3, grow: 0.9 }, { src: img.e2, grow: 1.2 }, { src: img.e4, grow: 0.9 }, { src: img.p2, grow: 1 }]} />
      </main>
      <Footer />
      <ChatButton />
    </>
  );
}
