import { homepageBestsellers, productPath } from "@/lib/products/model";
import { useCommerce } from "./StorefrontCommerce";
import { useProducts } from "@/lib/products/queries";
import { ProductImages } from "./ProductImages";
import { Link, useNavigate } from "@tanstack/react-router";
import "./scent-finder.css";
import { useRef, useState, useEffect } from "react";
import { ArrowRight, ArrowLeft, Star } from "lucide-react";
import { img, diffuserEditorial, diffuserSetEditorial, type Product } from "./data";
import "./hero-transition.css";

const slides: { title: string[]; body: string; image: string; href?: string; cta?: string; colour?: boolean }[] = [
  { title: ["Crafted with", "intention"], body: "Discover VOIX perfumes and room diffusers — scent for your skin, your space and your everyday rituals.", image: img.hero },
  { title: ["The Gold Coast,", "in a bottle"], body: "Twenty compositions of resin, spice and memory — conceived and finished by hand.", image: img.e2 },
  { title: ["Worn by", "icons"], body: "Award-winning niche perfumery, acclaimed across continents.", image: img.man },
  { title: ["Scent, for your", "own space"], body: "Set the atmosphere with VOIX room diffusers. A considered touch of fragrance for the spaces you call home.", image: "/voix-diffuser-living-room-vignette.png", href: "/room-diffusers", cta: "Explore room diffusers", colour: true },
  { title: ["A thoughtful gift.", "A scented home."], body: "Discover diffuser sets for everyday rituals and thoughtful gifting.", image: "/voix-diffuser-living-room.png", href: "/room-diffusers/diffuser-sets", cta: "Discover diffuser sets", colour: true },
];

export function Hero() {
  const [i, setRaw] = useState(0);
  const lockedUntil = useRef(0);
  const setI = (next: number) => {
    if (Date.now() < lockedUntil.current || next === i) return;
    lockedUntil.current = Date.now() + 420;
    setRaw(next);
  };
  return (
    <section className="voix-hero relative h-[80vh] min-h-[560px] overflow-hidden bg-ink text-cream">
      {slides.map((sl, k) => {
        let wordIndex = 0;
        const Heading = k === 0 ? "h1" : "h2";
        return (
          <div key={k} className={`voix-hero__slide ${k === i ? "is-active" : ""}`} aria-hidden={k !== i} inert={k !== i}>
            <div className="voix-hero__media">
              <img src={sl.image} alt="" width={1920} height={1088} className={`voix-hero__image object-cover ${sl.colour ? "" : "grayscale"}`} />
            </div>
            <div className="absolute inset-0 bg-ink/40" />
            <div className="relative flex h-full items-center pl-[clamp(20px,10vw,160px)] pr-6">
              <div className="max-w-md">
                <Heading className="text-[clamp(44px,5.4vw,76px)] font-light leading-[1.02]">
                  {sl.title.map((line, lineIndex) => (
                    <span className="block" key={lineIndex}>
                      {line.split(" ").map((word, index) => (
                        <span key={index} className="voix-hero__word"><span style={{ transitionDelay: k === i ? `${220 + wordIndex++ * 75}ms` : "0ms" }}>{word}</span></span>
                      ))}
                    </span>
                  ))}
                </Heading>
                <p className="voix-hero__copy mt-6 max-w-[340px] text-sm font-light leading-relaxed text-cream/80">{sl.body}</p>
                <div className="overflow-hidden mt-8">
                  <Link to={sl.href ?? "/shop"} className="voix-hero__cta btn btn-outline-light h-10 px-5">{sl.cta ?? "Explore perfumes"} <ArrowRight className="h-3 w-3" /></Link>
                </div>
              </div>
            </div>
          </div>
        );
      })}
      <div className="absolute z-10 bottom-8 left-[clamp(20px,10vw,160px)] flex items-center gap-2 sm:gap-4">
        <span className="eyebrow !text-[10px] text-cream/70">0{i + 1} / 0{slides.length}</span>
        {slides.map((_, k) => (
          <button key={k} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} className="voix-hero__progress" aria-current={k === i ? "true" : undefined}>
            {k === i && <span key={i} className="voix-hero__progress-fill" onAnimationEnd={(event) => {
              if (event.animationName === "voix-hero-progress") setRaw((v) => (v + 1) % slides.length);
            }} />}
          </button>
        ))}
      </div>
      <div className="absolute z-10 bottom-6 right-8 flex gap-2 text-cream/60">
        <button aria-label="Previous slide" onClick={() => setI((i + slides.length - 1) % slides.length)} className="p-2 hover:text-cream"><ArrowLeft className="h-4 w-4" strokeWidth={1} /></button>
        <button aria-label="Next slide" onClick={() => setI((i + 1) % slides.length)} className="p-2 hover:text-cream"><ArrowRight className="h-4 w-4" strokeWidth={1} /></button>
      </div>
    </section>
  );
}

export function ScentFinder() {
  const categories = [
    { title: "For Her", notes: "Floral · Oriental", to: "/women", action: "Browse" },
    { title: "For Him", notes: "Woody · Spice", to: "/men", action: "Browse" },
    { title: "Unisex", notes: "Floral · Amber · Oud", to: "/unisex", action: "Browse" },
    { title: "Discovery", notes: "Samples first", to: "/collections", action: "Get it" },
  ] as const;
  return (
    <section className="scent-finder" aria-labelledby="scent-finder-title">
      <div className="wrap">
        <p className="eyebrow text-gold">Find your scent</p>
        <h2 id="scent-finder-title">Find a perfume for you.<br className="hidden sm:block" /> Set the mood with room diffusers.</h2>
        <p className="mb-8 text-sm text-muted-foreground">Explore personal fragrance below, or <Link to="/room-diffusers" className="underline underline-offset-4">discover room diffusers for your home</Link>.</p>
        <div className="scent-finder__grid">
          {categories.map((category) => (
            <Link key={category.title} to={category.to} className="scent-finder__card" aria-label={`${category.action} ${category.title}`}>
              <h3>{category.title}</h3>
              <p>{category.notes}</p>
              <span>{category.action}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stars({ r, n }: { r: number; n: number }) {
  return (
    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
      <span className="flex text-gold" aria-label={`${r} out of 5 stars`}>
        {Array.from({ length: 5 }).map((_, k) => <Star key={k} className="h-3 w-3" fill="currentColor" strokeWidth={0} />)}
      </span>
      ({n})
    </div>
  );
}

function ProductCard({ p }: { p: Product }) {
  const commerce=useCommerce();
  const navigate=useNavigate();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function add(){setBusy(true);setError("");try{await commerce.add(p.id);}catch(e){setError(e instanceof Error?e.message:"Could not add to bag.");}finally{setBusy(false);}}
  return (
    <article className="group product-card">
      <div className={`relative block aspect-[4/5] overflow-hidden ${p.campaign ? "bg-ink" : "bg-paper"}`}>
        <Link to={productPath(p.slug)} aria-label={p.name} className="absolute inset-0"><ProductImages image={p.image} alternate={p.alternate} name={p.name} /></Link>
        <span className={`eyebrow absolute left-4 top-4 border px-2.5 py-1 !text-[9px] ${p.campaign ? "border-cream/50 text-cream" : "border-foreground/40 text-foreground"}`}>{p.label}</span>
        {p.soldOut && <span className="eyebrow absolute right-4 top-4 bg-ink px-2.5 py-1 !text-[9px] text-cream">Sold out</span>}
        {!p.soldOut && (
          <button disabled={busy} onClick={()=>{if(p.has_sizes)void navigate({to:productPath(p.slug)});else void add();}} className={`eyebrow absolute inset-x-0 bottom-0 bg-ink py-3.5 text-center !text-[10px] text-cream transition-transform duration-[350ms] ease-[cubic-bezier(.22,.61,.36,1)] translate-y-full group-hover:translate-y-0 group-focus-within:translate-y-0`}>
            {p.has_sizes ? "Select size" : busy ? "Adding…" : `Add to bag — ${p.price.split(" ")[0]}`}
          </button>
        )}
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="text-lg"><Link to={productPath(p.slug)}>{p.name}</Link></h3>
        <span className="text-[13px] text-muted-foreground">{p.price}</span>
      </div>
      <Stars r={p.rating} n={p.reviews} />{error&&<p role="alert" className="text-xs">{error}</p>}
    </article>
  );
}

export function ProductSection() {
  const query = useProducts();
  const products: Product[] = homepageBestsellers(query.data ?? []).map(p => ({ id:p.id, slug:p.slug, has_sizes:p.has_sizes, name: p.name, label: p.badge || p.name, price: `₵${p.price.toLocaleString()}${p.max_price ? ` – ₵${p.max_price.toLocaleString()}` : ""}`, rating: p.rating, reviews: p.reviews, image: p.primary_image_url, alternate: p.hover_image_url ?? "", soldOut: p.stock === 0 }));
  return (
    <section className="bg-[#f3ecdd] pb-28 pt-28"><div className="wrap">
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="eyebrow text-gold">The VOIX Collection</p>
          <h2 className="mt-4 text-[clamp(36px,3.8vw,54px)] leading-[1.05]">Bestsellers for you<br />and your home.</h2>
        </div>
        <Link to="/shop" className="btn btn-outline-dark">Explore perfumes</Link>
      </div>
      <div className="mt-14 grid gap-x-7 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {query.isPending && <p role="status">Loading bestsellers…</p>}
        {query.isError && <p role="alert">Bestsellers could not be loaded. <button onClick={() => void query.refetch()}>Try again</button></p>}
        {!query.isPending && !query.isError && products.length === 0 && <p className="col-span-full text-muted-foreground">Our bestseller edit is being curated. Explore perfumes and room diffusers below.</p>}
        {products.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
      <div className="mt-16 flex flex-wrap justify-center gap-4"><Link to="/shop" className="btn btn-gold">Explore perfumes</Link><Link to="/room-diffusers" className="btn btn-outline-dark">Explore room diffusers</Link></div></div>
    </section>
  );
}

export function Recognition() {
  const impressions = [
    ["FRESHNESS", "The stillness of water", "A quiet moment. A clear beginning. A fresh perspective."],
    ["MOVEMENT", "A scent that unfolds", "Discover fragrance as it unfolds on your skin or sets the atmosphere in your home."],
    ["DEPTH", "Beneath the surface", "Explore the layers that give a fragrance its individual character."],
    ["MEMORY", "An impression that stays", "Find a scent that becomes part of your own story."],
  ];
  return (
    <section className="bg-ink py-32 text-gold-soft">
      <div className="wrap text-center">
        <p className="eyebrow text-gold">The language of scent</p>
        <h2 className="mx-auto mt-5 text-[clamp(34px,3.8vw,54px)] leading-[1.08] text-cream">Like water, fragrance<br className="hidden sm:block" /> moves us.</h2>
        <p className="mx-auto mt-6 max-w-lg text-sm font-light leading-relaxed text-gold-soft/80">Water offers a way to think about scent: freshness at the surface, depth beneath it, and a movement that is always personal. Explore a different side of VOIX.</p>
        <div className="mx-auto mt-16 grid max-w-4xl border-l border-t border-line-dark sm:grid-cols-2">
          {impressions.map(([y, t, o]) => (
            <div key={t} className="border-b border-r border-line-dark px-8 py-10 text-left">
              <span className="eyebrow text-gold">{y}</span>
              <h3 className="mt-3 text-2xl text-cream">{t}</h3>
              <p className="mt-2 text-xs tracking-wider text-gold-soft/70">{o}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Discovery() {
  return (
    <section className="wrap grid items-center gap-16 py-28 lg:grid-cols-2">
      <div className="grid grid-cols-2 gap-3">
        {[{ src: img.e1, alt: "VOIX fragrance portrait", objectPosition: "center" }, { src: img.e3, alt: "VOIX sample collection", objectPosition: "center" }, diffuserSetEditorial, diffuserEditorial].map((image, k) => (
          <img key={k} src={image.src} alt={image.alt} style={{ objectPosition: image.objectPosition }} loading="lazy" className="aspect-[4/5] w-full object-cover" />
        ))}
      </div>
      <div className="max-w-lg">
        <p className="eyebrow text-gold">For you. For your space.</p>
        <h2 className="mt-5 text-[clamp(34px,3.6vw,52px)] leading-[1.06]">Find your scent.<br />Shape your atmosphere.</h2>
        <p className="mt-6 text-sm font-light leading-relaxed text-muted-foreground">Explore perfumes for your personal collection and room diffusers for the spaces you love. Start with perfume samples to find your signature, or discover a new atmosphere for your home.</p>
        <ul className="mt-8 space-y-4 text-sm">
          {["Perfumes for your personal scent ritual", "Room diffusers, refills and sets for your space", "Perfume sample collections to explore before choosing"].map((l) => (
            <li key={l} className="flex items-start gap-4"><span className="mt-2 h-1 w-1 shrink-0 bg-gold" />{l}</li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap gap-4"><Link to="/collections" className="btn btn-gold">Explore perfume collections</Link><Link to="/room-diffusers" className="btn btn-outline-dark">Explore room diffusers</Link></div>
      </div>
    </section>
  );
}

const reviews = [
  ["United Kingdom", "The Vatican is unlike anything in my collection. People stop me to ask what I’m wearing.", "Adwoa M."],
  ["United States", "Deeper Than Words lasts all day and dries down into something truly beautiful.", "Marcus T."],
  ["Nigeria", "Finally, luxury perfumery that smells like home. The craftsmanship is undeniable.", "Chiamaka O."],
  ["Ghana", "I started with the Discovery Set and ended up buying three full bottles.", "Kwame A."],
  ["France", "A niche house that stands beside the great Parisian names. Exceptional.", "Élodie R."],
  ["Canada", "Scent Of A Queen is elegant, warm and unforgettable. My signature now.", "Naomi B."],
];

export function Testimonials() {
  const ref = useRef<HTMLDivElement>(null);
  const [prog, setProg] = useState(0);
  const scroll = (d: number) => ref.current?.scrollBy({ left: d * 340, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <section className="overflow-hidden bg-ink py-32 text-gold-soft">
      <div className="wrap text-center">
        <p className="eyebrow text-gold">In their words</p>
        <h2 className="mt-5 text-[clamp(34px,3.8vw,54px)] text-cream">Loved in over 15 countries.</h2>
      </div>
      <div ref={ref} onScroll={(e) => { const t = e.currentTarget; setProg(t.scrollLeft / (t.scrollWidth - t.clientWidth || 1)); }} className="mt-16 flex snap-x gap-5 overflow-x-auto pl-[clamp(20px,7vw,120px)] pr-10 [scrollbar-width:none]">
        {reviews.map(([c, q, n]) => (
          <figure key={n} className="w-[320px] shrink-0 snap-start border border-line-dark bg-ink-2 p-8">
            <div className="flex items-center justify-between">
              <span className="font-serif text-4xl leading-none text-gold">“</span>
              <span className="eyebrow !text-[9px] text-gold-soft/60">{c}</span>
            </div>
            <div className="mt-4 flex text-gold">{Array.from({ length: 5 }).map((_, k) => <Star key={k} className="h-3 w-3" fill="currentColor" strokeWidth={0} />)}</div>
            <blockquote className="mt-5 font-serif text-xl leading-snug text-cream">{q}</blockquote>
            <figcaption className="eyebrow mt-6 !text-[10px] text-gold-soft/70">— {n}</figcaption>
          </figure>
        ))}
      </div>
      <div className="wrap mt-12 flex items-center gap-6">
        <div className="relative h-px flex-1 bg-line-dark"><div className="absolute inset-y-0 left-0 bg-gold" style={{ width: `${20 + prog * 80}%` }} /></div>
        <button aria-label="Previous" onClick={() => scroll(-1)} className="p-2 hover:text-cream"><ArrowLeft className="h-4 w-4" strokeWidth={1} /></button>
        <button aria-label="Next" onClick={() => scroll(1)} className="p-2 hover:text-cream"><ArrowRight className="h-4 w-4" strokeWidth={1} /></button>
      </div>
    </section>
  );
}

export function Mission() {
  return (
    <section className="wrap grid gap-14 py-32 lg:grid-cols-[1.3fr_1fr] lg:gap-24">
      <div>
        <p className="eyebrow text-gold">The House — Est. 2017</p>
        <blockquote className="mt-6 font-serif text-[clamp(28px,3vw,42px)] font-light italic leading-[1.2]">“The world’s next great fragrances will carry the scent of a continent too long left out of the story.”</blockquote>
      </div>
      <div className="self-end">
        <p className="text-sm font-light leading-relaxed text-muted-foreground">Rooted in Accra, VOIX brings together personal fragrance and home fragrance. Explore perfumes that become part of your story and room diffusers that bring character to the spaces you call your own.</p>
        <div className="mt-10 grid grid-cols-3 border-t border-line pt-8">
          {[["20", "Fragrances"], ["15+", "Countries"], ["2017", "Founded"]].map(([n, l]) => (
            <div key={l}><div className="font-serif text-4xl">{n}</div><div className="eyebrow mt-2 !text-[9px] text-muted-foreground">{l}</div></div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Heritage() {
  return (
    <section className="bg-ink text-gold-soft">
      <div className="wrap grid items-center gap-16 py-28 lg:grid-cols-2">
        <div className="max-w-lg">
          <p className="eyebrow text-gold">VOIX</p>
          <h2 className="mt-5 text-[clamp(34px,3.8vw,54px)] leading-[1.06] text-cream">The Gold Coast,<br />distilled into scent.</h2>
          <p className="mt-6 text-sm font-light leading-relaxed text-gold-soft/80">Ghana has always traded in precious things — gold, kente, cocoa, shea. VOIX adds fragrance to that lineage, reimagining the Gold Coast through resins, woods and spice, and proving African luxury belongs at the very top of perfumery.</p>
          <div className="mt-10 border-t border-line-dark">
            {[["Artisanal Craftsmanship", "Composed, blended and assembled by hand in Accra"], ["Cultural Authenticity", "Inspired by Ghana’s traditions, landscapes and rituals"], ["Uncompromising Materials", "Premium oils, patient maceration, small batches"]].map(([t, d]) => (
              <div key={t} className="grid gap-2 border-b border-line-dark py-5 sm:grid-cols-[1fr_1.4fr]">
                <h3 className="text-xl text-cream">{t}</h3>
                <p className="text-[13px] font-light text-gold-soft/70">{d}</p>
              </div>
            ))}
          </div>
        </div>
        <img src={img.man} alt="VOIX campaign portrait" loading="lazy" className="aspect-[4/5] w-full object-cover grayscale" />
      </div>
    </section>
  );
}

export function Perfumer() {
  return (
    <section className="wrap grid items-center gap-16 py-32 lg:grid-cols-2">
      <img src={img.founder} alt="Maxwell Arthur Jr., founder and perfumer" loading="lazy" className="aspect-[4/5] w-full object-cover" />
      <div className="max-w-lg">
        <p className="eyebrow text-gold">The Perfumer</p>
        <h2 className="mt-5 text-[clamp(36px,4vw,56px)] leading-none">Maxwell Arthur Jr.</h2>
        <blockquote className="mt-8 border-l border-gold pl-6 font-serif text-2xl italic leading-snug">“I began VOIX from the trunk of my car. The dream was always larger than the road I was driving.”</blockquote>
        <p className="mt-8 text-sm font-light leading-relaxed text-muted-foreground">Founder and in-house perfumer, Maxwell composes every VOIX fragrance himself. Self-taught and relentlessly exacting, he has been recognised as one of Africa’s most influential creative entrepreneurs, with awards for innovation, manufacturing and brand excellence.</p>
        <a href="#" className="btn btn-outline-dark mt-10">Meet the perfumer <ArrowRight className="h-3 w-3" /></a>
      </div>
    </section>
  );
}

export function FinalCTA() {
  return (
    <section className="bg-ink py-32 text-center text-gold-soft">
      <div className="wrap">
        <p className="eyebrow text-gold">Find yours</p>
        <h2 className="mx-auto mt-5 text-[clamp(34px,4vw,58px)] leading-[1.06] text-cream">Your signature scent.<br className="hidden sm:block" /> Your home’s atmosphere.</h2>
        <p className="mx-auto mt-6 max-w-md text-sm font-light leading-relaxed text-gold-soft/80">From perfumes to room diffusers, discover a different way to make scent part of every day.</p>
        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
          <Link to="/shop" className="btn btn-gold">Explore perfumes</Link>
          <Link to="/room-diffusers" className="btn text-gold-soft hover:text-cream">Explore room diffusers <ArrowRight className="h-3 w-3" /></Link>
        </div>
      </div>
    </section>
  );
}
