import { AnnouncementBar, Navbar, Footer, ChatButton } from "./Chrome";
import { CollectionHero, EditorialStrip } from "./Collection";
import { LiveCollectionGrid } from "./LiveCollectionGrid";
import { img } from "./data";
import hero from "@/assets/men-hero.jpg";

const strip = [{ src: img.e1, grow: 1.1 }, { src: img.e3, grow: 0.9 }, { src: img.e2, grow: 1.2 }, { src: img.e4, grow: 0.9 }, { src: img.man, grow: 1 }];

export function CollectionPage({ title, category, cta, showCategoryFilter }: { title: string; category?: string; cta?: string; showCategoryFilter?: boolean }) {
  return (
    <>
      <AnnouncementBar message="✦ Award-winning perfumery" />
      <Navbar activeParent="Fragrance" />
      <main>
        <CollectionHero title={title} image={hero} cta={cta} />
        <LiveCollectionGrid category={category} showCategoryFilter={showCategoryFilter} />
        <EditorialStrip images={strip} />
      </main>
      <Footer />
      <ChatButton />
    </>
  );
}
