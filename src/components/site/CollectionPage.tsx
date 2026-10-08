import { AnnouncementBar, Navbar, Footer, ChatButton } from "./Chrome";
import { CollectionHero, CollectionGrid, EditorialStrip } from "./Collection";
import type { CatalogProduct } from "./catalog";
import { img } from "./data";
import hero from "@/assets/men-hero.jpg";

const strip = [{ src: img.e1, grow: 1.1 }, { src: img.e3, grow: 0.9 }, { src: img.e2, grow: 1.2 }, { src: img.e4, grow: 0.9 }, { src: img.man, grow: 1 }];

export function CollectionPage({ title, products, cta, showCategoryFilter }: { title: string; products: CatalogProduct[]; cta?: string; showCategoryFilter?: boolean }) {
  return (
    <>
      <AnnouncementBar message="✦ Award-winning perfumery" />
      <Navbar activeParent="Fragrance" />
      <main>
        <CollectionHero title={title} image={hero} cta={cta} />
        <CollectionGrid products={products} floor={300} ceil={6550} showCategoryFilter={showCategoryFilter} />
        <EditorialStrip images={strip} />
      </main>
      <Footer />
      <ChatButton />
    </>
  );
}
