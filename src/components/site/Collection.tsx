import { Link, useNavigate } from "@tanstack/react-router";
import { productPath } from "@/lib/products/model";
import { useCommerce } from "./StorefrontCommerce";
import { Strip } from "./Chrome";
import { ProductImages } from "./ProductImages";
import type { CSSProperties } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, Star } from "lucide-react";

export type CollectionProduct = {
  featured?: boolean;
  new_arrival?: boolean;
  sold_units?: number;
  created?: number;
  searchText?: string;
  facets?: Record<string, string[]>;
  product_type?: string;
  shadeCount?: number;
  id: string;
  slug: string;
  has_sizes: boolean;
  name: string;
  category: string;
  badge: string;
  min: number;
  max?: number;
  rating: number;
  reviews: number;
  image: string;
  alt: string;
  soldOut?: boolean;
  added: number;
};

const ease = "ease-[cubic-bezier(0.22,1,0.36,1)]";
const cedi = (n: number) => `₵${n.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
const priceLabel = (p: CollectionProduct) =>
  p.max ? `${cedi(p.min)} – ${cedi(p.max)}` : cedi(p.min);

const sorts = [
  "Featured first",
  "Newest",
  "Price: low to high",
  "Price: high to low",
  "Alphabetical",
  "Best Selling",
] as const;
type Sort = (typeof sorts)[number];

export function CollectionHero({
  title,
  image,
  cta = "Shop the whole collections",
}: {
  title: string;
  image: string;
  cta?: string | undefined;
}) {
  return (
    <section className="relative h-[clamp(320px,30vw,420px)] overflow-hidden bg-ink">
      <img
        src={image}
        alt=""
        width={1920}
        height={768}
        className="fade-in absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-ink/35" />
      <div className="relative flex h-full items-center pl-[clamp(20px,10vw,160px)] pr-6">
        <div>
          <h1 className="rise text-[clamp(44px,4.6vw,66px)] font-light leading-none text-cream [animation-delay:80ms]">
            {title}
          </h1>
          <a
            href="#collection"
            className="rise btn btn-gold mt-8 h-14 w-[315px] max-w-full [animation-delay:140ms] hover:scale-[1.01]"
          >
            {cta}
          </a>
        </div>
      </div>
    </section>
  );
}

function SortMenu({
  value,
  onChange,
  diffuser = false,
}: {
  value: Sort;
  onChange: (s: Sort) => void;
  diffuser?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", c);
    document.addEventListener("keydown", k);
    return () => {
      document.removeEventListener("mousedown", c);
      document.removeEventListener("keydown", k);
    };
  }, []);
  return (
    <div ref={ref} className="flex items-center gap-4">
      <span className="eyebrow text-foreground">Sort</span>
      <div className="relative">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex h-[52px] w-[180px] items-center justify-between border border-line bg-paper px-4 text-[13px]"
        >
          {value}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
            strokeWidth={1.2}
          />
        </button>
        <ul
          role="listbox"
          className={`absolute right-0 top-full z-20 mt-1 w-[180px] border border-line bg-paper motion-dropdown ${open ? "is-open" : ""}`}
        >
          {sorts
            .filter((s) => diffuser || s !== "Best Selling")
            .map((s, index) => (
              <li
                key={s}
                style={{ "--item-index": index } as CSSProperties}
                role="option"
                aria-selected={s === value}
              >
                <button
                  type="button"
                  onClick={() => {
                    onChange(s);
                    setOpen(false);
                  }}
                  className={`w-full px-4 py-2.5 text-left text-[13px] transition-colors hover:bg-muted hover:text-gold ${s === value ? "text-gold" : ""}`}
                >
                  {s}
                </button>
              </li>
            ))}
        </ul>
      </div>
    </div>
  );
}

export function CollectionCard({
  p,
  onAdd,
}: {
  p: CollectionProduct;
  onAdd: (p: CollectionProduct) => void;
}) {
  const commerce = useCommerce();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function add() {
    if (p.has_sizes) {
      void navigate({ to: productPath(p.slug) });
      return;
    }
    setBusy(true);
    setError("");
    try {
      await commerce.add(p.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add to bag.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="group product-card">
      <div className="relative aspect-[4/5] overflow-hidden bg-porcelain">
        <Link to={productPath(p.slug)} aria-label={p.name} className="absolute inset-0">
          <ProductImages image={p.image} alternate={p.alt} name={p.name} contain />
        </Link>
        <span className="eyebrow pointer-events-none absolute left-4 top-4 border border-gold px-2.5 py-1 !text-[9px] text-gold group-hover:bg-porcelain/80">
          {p.badge}
        </span>
        {p.soldOut ? (
          <div
            className={`eyebrow pointer-events-none absolute inset-x-0 bottom-0 flex h-[70px] translate-y-full items-center justify-center bg-ink-2 text-cream opacity-0 transition-all duration-[350ms] ${ease} group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100`}
          >
            Sold out
          </div>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => void add()}
            className={`eyebrow absolute inset-x-0 bottom-0 flex h-[70px] translate-y-full items-center justify-center bg-gold text-ink opacity-0 transition-all duration-[350ms] ${ease} hover:bg-gold-soft focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100`}
          >
            {p.has_sizes
              ? p.shadeCount
                ? "Select shade"
                : "Select size"
              : busy
                ? "Adding…"
                : `Add to bag · ${cedi(p.min)}`}
          </button>
        )}
      </div>
      <div className="mt-5 border-t border-line pt-5">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-[clamp(22px,2vw,30px)] leading-tight">
            <Link to={productPath(p.slug)}>{p.name}</Link>
          </h3>
          <span className="shrink-0 text-[13px] text-muted-foreground">{priceLabel(p)}</span>
        </div>
        <p className="eyebrow mt-1 !text-[10px] text-gold">{p.category}</p>
        {Boolean(p.shadeCount) && (
          <p className="mt-2 text-xs text-muted-foreground">
            {p.shadeCount} {p.shadeCount === 1 ? "shade" : "shades"}
          </p>
        )}
        <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="flex text-foreground" aria-label={`${p.rating} out of 5 stars`}>
            {Array.from({ length: 5 }).map((_, k) => (
              <Star key={k} className="h-3 w-3" fill="currentColor" strokeWidth={0} />
            ))}
          </span>
          ({p.reviews})
        </div>
      </div>
      {error && (
        <p role="alert" className="text-xs py-2">
          {error}
        </p>
      )}
    </article>
  );
}

const cats = [
  "All",
  "Body Care",
  "Collections",
  "Limited Editions",
  "Men",
  "New",
  "Unisex",
  "Women",
];

export function CollectionGrid({
  products,
  floor,
  ceil,
  showCategoryFilter,
  diffuser = false,
}: {
  diffuser?: boolean;
  products: (CollectionProduct & { tags?: string[] })[];
  floor: number;
  ceil: number;
  showCategoryFilter?: boolean | undefined;
}) {
  const [sort, setSort] = useState<Sort>("Featured first");
  const [lo, setLo] = useState(String(floor));
  const [hi, setHi] = useState(String(ceil));
  const [range, setRange] = useState<[number, number]>([floor, ceil]);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(true);
  const [added, setAdded] = useState<string | null>(null);
  const [cat, setCat] = useState("All");
  const [facets, setFacets] = useState<Record<string, string[]>>({});
  const [inStock, setInStock] = useState(false),
    [newOnly, setNewOnly] = useState(false);
  const groups: Record<string, string[]> = {};
  if (diffuser)
    for (const p of products)
      for (const [key, values] of Object.entries(p.facets ?? {}))
        groups[key] = Array.from(
          new Set([...(groups[key] ?? []), ...values.filter(Boolean)]),
        ).sort();

  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim().toLowerCase()), 200);
    return () => clearTimeout(t);
  }, [q]);

  const list = useMemo(() => {
    const r = products.filter(
      (p) =>
        (p.max ?? p.min) >= range[0] &&
        p.min <= range[1] &&
        (diffuser
          ? query
              .split(/\s+/)
              .every((word) => (p.searchText ?? p.name.toLowerCase()).includes(word))
          : p.name.toLowerCase().includes(query)) &&
        (cat === "All" || p.tags?.includes(cat)) &&
        (!diffuser ||
          ((!inStock || !p.soldOut) &&
            (!newOnly || p.new_arrival) &&
            Object.entries(facets).every(
              ([key, values]) => !values.length || values.some((v) => p.facets?.[key]?.includes(v)),
            ))),
    );
    const s = [...r];
    if (sort === "Newest")
      s.sort((a, b) => (diffuser ? (b.created ?? 0) - (a.created ?? 0) : b.added - a.added));
    if (sort === "Best Selling") s.sort((a, b) => (b.sold_units ?? 0) - (a.sold_units ?? 0));
    if (diffuser && sort === "Featured first")
      s.sort((a, b) => Number(b.featured) - Number(a.featured));
    if (sort === "Price: low to high") s.sort((a, b) => a.min - b.min);
    if (sort === "Price: high to low") s.sort((a, b) => b.min - a.min);
    if (sort === "Alphabetical") s.sort((a, b) => a.name.localeCompare(b.name));
    return s;
  }, [products, range, query, sort, cat, diffuser, facets, inStock, newOnly]);

  // brief fade out → swap → fade in when results change
  const key = JSON.stringify(list);
  const [shown, setShown] = useState(list);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setVisible(false);
    const t = setTimeout(() => {
      setShown(list);
      setVisible(true);
    }, 120);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const apply = () => {
    const a = Number(lo) || floor,
      b = Number(hi) || ceil;
    setRange([Math.min(a, b), Math.max(a, b)]);
  };
  const reset = () => {
    setLo(String(floor));
    setHi(String(ceil));
    setRange([floor, ceil]);
    setQ("");
    setSort("Featured first");
    setCat("All");
    setFacets({});
    setInStock(false);
    setNewOnly(false);
  };
  const onAdd = (p: CollectionProduct) => {
    setAdded(p.name);
    setTimeout(() => setAdded(null), 2500);
  };

  const field =
    "h-12 w-full max-w-[115px] border border-line bg-paper px-3 text-sm outline-none focus:border-gold";

  return (
    <section id="collection" className="scroll-mt-16 bg-porcelain">
      <div className="mx-auto w-full max-w-[1600px] px-[clamp(20px,8vw,140px)] pb-28 pt-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="eyebrow text-foreground">
            {shown.length} {shown.length === 1 ? "product" : "products"}
          </p>
          <SortMenu diffuser={diffuser} value={sort} onChange={setSort} />
        </div>
        <div className="mt-12 grid gap-12 lg:grid-cols-[19%_1fr] lg:gap-[4%]">
          <aside>
            {diffuser && (
              <>
                <div className="mb-8 space-y-3">
                  <label className="flex gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={inStock}
                      onChange={(e) => setInStock(e.target.checked)}
                    />
                    In stock
                  </label>
                  {products.some((p) => p.new_arrival) && (
                    <label className="flex gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={newOnly}
                        onChange={(e) => setNewOnly(e.target.checked)}
                      />
                      New arrivals
                    </label>
                  )}
                </div>
                {Object.entries(groups)
                  .filter(([, v]) => v.length > 0)
                  .map(([key, values]) => (
                    <fieldset key={key} className="mb-8 border-t border-line pt-5">
                      <legend className="eyebrow pr-2">{key}</legend>
                      {values.map((v) => (
                        <label key={v} className="mt-3 flex gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={facets[key]?.includes(v) ?? false}
                            onChange={(e) =>
                              setFacets((f) => ({
                                ...f,
                                [key]: e.target.checked
                                  ? [...(f[key] ?? []), v]
                                  : (f[key] ?? []).filter((x) => x !== v),
                              }))
                            }
                          />
                          {v}
                        </label>
                      ))}
                    </fieldset>
                  ))}
              </>
            )}

            {showCategoryFilter && (
              <div className="mb-10">
                <h2 className="font-serif text-2xl tracking-[0.2em]">CATEGORY</h2>
                <div className="mt-6 flex flex-wrap gap-2">
                  {cats.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={c === cat}
                      onClick={() => setCat(c)}
                      className={`eyebrow border px-3 py-2 !text-[10px] transition-colors ${c === cat ? "border-gold text-gold" : "border-line text-foreground hover:border-gold hover:text-gold"}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <h2 className="font-serif text-2xl tracking-[0.2em]">PRICE (₵)</h2>
            <form
              className="mt-6"
              onSubmit={(e) => {
                e.preventDefault();
                apply();
              }}
            >
              <div className="flex items-center gap-2">
                <input
                  aria-label="Minimum price"
                  inputMode="numeric"
                  value={lo}
                  onChange={(e) => setLo(e.target.value.replace(/\D/g, ""))}
                  className={field}
                />
                <span className="text-muted-foreground">–</span>
                <input
                  aria-label="Maximum price"
                  inputMode="numeric"
                  value={hi}
                  onChange={(e) => setHi(e.target.value.replace(/\D/g, ""))}
                  className={field}
                />
              </div>
              <button className="btn btn-outline-dark mt-5 bg-porcelain">Apply</button>
            </form>
            <button
              type="button"
              onClick={reset}
              className="eyebrow mt-5 block !text-[10px] text-gold hover:text-foreground"
            >
              Reset all
            </button>
          </aside>
          <div>
            <label className="flex h-14 items-center gap-3 border border-line bg-paper px-5">
              <Search className="h-4 w-4 text-muted-foreground" strokeWidth={1.2} />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={diffuser ? "Search room diffusers..." : "Search fragrances..."}
                aria-label={diffuser ? "Search room diffusers" : "Search fragrances"}
                className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </label>
            <div
              className={`mt-10 transition-opacity ${visible ? "opacity-100 duration-[220ms]" : "opacity-0 duration-[120ms]"}`}
            >
              {shown.length ? (
                <div className="grid gap-x-7 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                  {shown.map((p) => (
                    <CollectionCard key={p.name} p={p} onAdd={onAdd} />
                  ))}
                </div>
              ) : (
                <p className="py-20 text-center text-sm text-muted-foreground">
                  {diffuser
                    ? products.length
                      ? "No products match your filters."
                      : "No products available yet."
                    : "No fragrances match your filters."}
                  {diffuser && (
                    <Link to="/room-diffusers/$category" params={{category:"all"}} className="eyebrow block mt-6 text-gold">
                      Explore all room diffusers
                    </Link>
                  )}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      {added && (
        <div
          role="status"
          className="reveal fixed bottom-5 left-1/2 z-50 -translate-x-1/2 bg-ink px-6 py-3 text-[13px] text-cream"
        >
          {added} added to your bag
        </div>
      )}
    </section>
  );
}

export function EditorialStrip({ images }: { images: { src: string; grow: number; alt?: string; objectPosition?: string }[] }) {
  return (
    <div className="border-t-2 border-gold">
      <Strip images={images.map((image) => ({ ...image, alt: image.alt ?? "VOIX editorial" }))} expandable h="h-[clamp(220px,26vw,380px)]" />
    </div>
  );
}
