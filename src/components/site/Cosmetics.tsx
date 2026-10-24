import { Link } from "@tanstack/react-router";
import { useProducts, toCollectionProduct } from "@/lib/products/queries";
import {
  cosmeticsCategories,
  categoryPath,
  isCosmetic,
  type LiveProduct,
} from "@/lib/products/model";
import { AnnouncementBar, Navbar, Footer, ChatButton } from "./Chrome";
import { CollectionHero, CollectionGrid, CollectionCard } from "./Collection";
const editorial = "/voix-beauty-editorial.jpg";
export const cosmeticsPages: Record<string, string> = Object.fromEntries([
  ...cosmeticsCategories.map((c) => [c.toLowerCase().replaceAll(" ", "-"), c]),
  ["new-arrivals", "New Arrivals"],
  ["all", "All Cosmetics"],
]);
export function cosmeticsMeta(title: string) {
  const description = `Explore ${title.toLowerCase()} from VOIX Beauty. Discover your beauty ritual. Your Scent, Your Voice.`;
  return {
    meta: [
      { title: `${title} — VOIX Beauty` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — VOIX Beauty` },
      { property: "og:description", content: description },
      {
        property: "og:image",
        content: "https://voixperfumes.vercel.app/voix-beauty-editorial.jpg",
      },
      { property: "og:type", content: "website" },
    ],
  };
}
function ProductSection({
  title,
  products,
  href,
}: {
  title: string;
  products: LiveProduct[];
  href: string;
}) {
  return (
    <section className="wrap py-20">
      <div className="flex flex-wrap justify-between items-end gap-6 mb-10">
        <div>
          <p className="eyebrow text-gold">VOIX BEAUTY</p>
          <h2 className="mt-3 text-4xl md:text-5xl">{title}</h2>
        </div>
        <Link to={href} className="eyebrow text-gold">
          Explore the edit →
        </Link>
      </div>
      {products.length ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-7">
          {products.slice(0, 4).map((p) => (
            <CollectionCard key={p.id} p={toCollectionProduct(p)} onAdd={() => {}} />
          ))}
        </div>
      ) : (
        <p className="border-y border-line py-12 text-muted-foreground">
          No products available yet.
        </p>
      )}
    </section>
  );
}
export function CosmeticsPage({ category }: { category?: string }) {
  const query = useProducts();
  const all = (query.data ?? []).filter(isCosmetic);
  const title = category ? cosmeticsPages[category]! : "Cosmetics";
  const products =
    category === "new-arrivals"
      ? all.filter((p) => p.new_arrival || p.tags.includes("New"))
      : category && category !== "all"
        ? all.filter((p) => p.category === title)
        : all;
  const loading = query.isPending ? (
    <p className="wrap py-20" role="status">
      Loading cosmetics…
    </p>
  ) : query.isError ? (
    <p role="alert" className="wrap py-20">
      Cosmetics could not be loaded.{" "}
      <button className="underline" onClick={() => void query.refetch()}>
        Try again
      </button>
    </p>
  ) : null;
  return (
    <>
      <AnnouncementBar />
      <Navbar activeParent="Cosmetics" />
      <main>
        {category ? (
          <>
            <CollectionHero title={title} image={editorial} cta="Explore the collection" />
            {loading || (
              <CollectionGrid
                key={category}
                beauty
                products={products.map(toCollectionProduct)}
                floor={0}
                ceil={Math.max(1000, ...products.map((p) => p.max_price ?? p.price))}
              />
            )}
          </>
        ) : (
          <>
            <section className="relative bg-ink text-cream overflow-hidden min-h-[560px] flex items-center">
              <img
                src={editorial}
                width={1672}
                height={941}
                alt="VOIX Beauty editorial portrait with warm, understated makeup"
                className="absolute inset-0 w-full h-full object-cover object-[65%_center]"
                fetchPriority="high"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/20 to-transparent" />
              <div className="wrap relative py-24">
                <p className="eyebrow text-gold">VOIX BEAUTY</p>
                <h1 className="text-[clamp(48px,5.5vw,84px)] leading-[1.05] max-w-[600px] mt-6">
                  Beauty, in your
                  <br />
                  own voice.
                </h1>
                <p className="max-w-sm mt-6 text-sm leading-7 text-cream/85">
                  Colour, care and the rituals that make you feel like you. Discover a new
                  expression of VOIX.
                </p>
                <Link
                  to="/cosmetics/$category"
                  params={{ category: "all" }}
                  className="btn btn-gold mt-9"
                >
                  Shop cosmetics
                </Link>
              </div>
            </section>
            <section className="wrap py-20">
              <p className="eyebrow text-gold">THE BEAUTY WARDROBE</p>
              <h2 className="text-4xl md:text-5xl mt-3 mb-10">Shop by category.</h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {cosmeticsCategories.slice(0, 4).map((c, i) => {
                  const image = all.find((p) => p.category === c)?.primary_image_url;
                  return (
                    <Link
                      to={categoryPath(c)}
                      key={c}
                      className="group block border-b border-line pb-5"
                    >
                      <div className="aspect-[4/5] overflow-hidden bg-porcelain relative">
                        {image ? (
                          <img
                            src={image}
                            alt={`${c} — VOIX Beauty`}
                            loading="lazy"
                            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="h-full bg-ink text-cream flex flex-col justify-between p-6">
                            <span className="eyebrow text-gold">0{i + 1}</span>
                            <span className="text-2xl sm:text-4xl font-serif">{c}</span>
                            <span className="eyebrow text-gold">Discover →</span>
                          </div>
                        )}
                      </div>
                      <h3 className="text-3xl mt-5">{c}</h3>
                    </Link>
                  );
                })}
              </div>
            </section>
            {loading || (
              <>
                <ProductSection
                  title="New in beauty."
                  products={[...all]
                    .filter((p) => p.new_arrival || p.tags.includes("New"))
                    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))}
                  href="/cosmetics/new-arrivals"
                />
                <ProductSection
                  title="Bestsellers."
                  products={[...all]
                    .filter((p) => (p.sold_units ?? 0) > 0)
                    .sort((a, b) => (b.sold_units ?? 0) - (a.sold_units ?? 0))}
                  href="/cosmetics/all"
                />
              </>
            )}
            <section className="bg-ink text-cream py-24">
              <div className="wrap max-w-3xl text-center">
                <p className="eyebrow text-gold">BEAUTY SETS</p>
                <h2 className="text-5xl mt-6">A ritual, beautifully together.</h2>
                <p className="mt-6 text-cream/70">
                  Explore beauty sets and find your next everyday ritual.
                </p>
                <Link
                  to="/cosmetics/$category"
                  params={{ category: "beauty-sets" }}
                  className="btn btn-gold mt-8"
                >
                  Discover beauty sets
                </Link>
              </div>
            </section>
          </>
        )}
      </main>
      <Footer />
      <ChatButton />
    </>
  );
}
