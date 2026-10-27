import { VariantSelector } from "./VariantSelector";
import { isDiffuser, diffuserFields } from "@/lib/products/model";
import { useStorePublic } from "@/lib/commerce/queries";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ZoomIn, MapPin, Star, Headphones } from "lucide-react";
import { getProduct } from "@/lib/products/api";
import {
  categoryPath,
  productPricing,
  purchaseOption,
  type LiveProduct,
} from "@/lib/products/model";
import { storePolicies } from "@/lib/products/policies";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AnnouncementBar, Navbar, Footer, Strip } from "./Chrome";
import { stripC } from "./data";
import { ghs, useCommerce } from "./StorefrontCommerce";
import "./product-detail.css";
function Accordion({ title, content }: { title: string; content: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="detail-accordion">
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        {title}
        <span>{open ? "−" : "+"}</span>
      </button>
      <div className={`detail-accordion-body ${open ? "is-open" : ""}`} inert={!open}>
        <div>
          <p>{content}</p>
        </div>
      </div>
    </div>
  );
}
function Detail({ product: p }: { product: LiveProduct }) {
  const [previousIndex, setPreviousIndex] = useState(0);
  const [index, setIndex] = useState(0),
    [zoom, setZoom] = useState(false),
    [variantId, setVariantId] = useState<string | null>(null),
    [quantity, setQuantity] = useState(1),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const diffuser = isDiffuser(p);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const commerce = useCommerce();
  const images = p.images.length
    ? p.images
    : [
        {
          id: p.id,
          image_url: p.primary_image_url,
          alt_text: p.name,
          sort_order: 0,
          is_primary: true,
          is_hover: false,
        },
      ];
  const current = Math.min(index, images.length - 1);
  const option = purchaseOption(p, variantId);
  const pricing = productPricing(p);
  const available = option?.stock ?? 0;
  const price = option
    ? ghs(option.price)
    : `${ghs(pricing.price)}${pricing.max_price ? ` – ${ghs(pricing.max_price)}` : ""}`;
  const selectImage = (next: number) => {
    setPreviousIndex(current);
    setIndex(next);
  };
  const change = (delta: number) => selectImage((current + delta + images.length) % images.length);
  async function add() {
    if (busy || !option || !available) return;
    setBusy(true);
    setError("");
    try {
      await commerce.add(p.id, variantId, Math.min(quantity, available));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add to bag.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <main className="product-detail">
        <div className="wrap">
          <nav className="detail-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/shop">Shop</Link>
            <span>/</span>
            <Link to={categoryPath(p.category)}>{p.category}</Link>
            <span>/</span>
            <span>{p.name}</span>
          </nav>
          <div className="detail-columns">
            <div className="detail-gallery">
              <div
                className="detail-stage"
                tabIndex={0}
                aria-label="Product image gallery"
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    change(-1);
                  }
                  if (e.key === "ArrowRight") {
                    e.preventDefault();
                    change(1);
                  }
                }}
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  if (t) touch.current = { x: t.clientX, y: t.clientY };
                }}
                onTouchEnd={(e) => {
                  const t = e.changedTouches[0],
                    start = touch.current;
                  if (
                    t &&
                    start &&
                    Math.abs(t.clientX - start.x) > 45 &&
                    Math.abs(t.clientX - start.x) > Math.abs(t.clientY - start.y)
                  )
                    change(t.clientX < start.x ? 1 : -1);
                  touch.current = null;
                }}
              >
                {images.map((image, i) => (
                  <img
                    key={image.id}
                    className={i === current ? "is-selected" : ""}
                    src={i === current || i === previousIndex ? image.image_url : undefined}
                    alt={image.alt_text || `${p.name} — view ${i + 1}`}
                    loading={i === 0 ? "eager" : "lazy"}
                    fetchPriority={i === 0 ? "high" : "auto"}
                    aria-hidden={i !== current}
                  />
                ))}
                <button
                  className="detail-zoom"
                  aria-label="Zoom product image"
                  onClick={() => setZoom(true)}
                >
                  <ZoomIn size={18} />
                </button>
                <span className="detail-counter" aria-live="polite">
                  {current + 1} / {images.length}
                </span>
                {images.length > 1 && (
                  <>
                    <button
                      className="detail-prev"
                      aria-label="Previous product image"
                      onClick={() => change(-1)}
                    >
                      <ArrowLeft size={18} />
                    </button>
                    <button
                      className="detail-next"
                      aria-label="Next product image"
                      onClick={() => change(1)}
                    >
                      <ArrowRight size={18} />
                    </button>
                  </>
                )}
              </div>
              <div className="detail-thumbnails" aria-label="Product thumbnails">
                {images.map((image, i) => (
                  <button
                    key={image.id}
                    aria-label={`Show product image ${i + 1}`}
                    aria-pressed={i === current}
                    onClick={() => selectImage(i)}
                  >
                    <img
                      src={image.image_url}
                      alt={image.alt_text || `${p.name} view ${i + 1}`}
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="detail-info">
              {(diffuser || p.fragrance_type) && (
                <p className="eyebrow text-gold">
                  {diffuser
                    ? `${p.category}${p.subcategory ? ` · ${p.subcategory}` : ""}`
                    : p.fragrance_type}
                </p>
              )}
              <h1>{p.name}</h1>
              <div className="detail-rating">
                {p.reviews > 0 ? (
                  <>
                    <span aria-label={`${p.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          size={12}
                          fill={i < Math.round(p.rating) ? "currentColor" : "none"}
                        />
                      ))}
                    </span>
                    <span>
                      {p.rating.toFixed(1)} · {p.reviews} reviews
                    </span>
                  </>
                ) : (
                  <Link to="/reviews">No reviews yet — be the first</Link>
                )}
              </div>
              {p.short_tagline && <p className="detail-tagline">{p.short_tagline}</p>}
              {p.description && <p className="detail-description">{p.description}</p>}
              <div className="detail-price" aria-live="polite">
                {price}
              </div>
              {p.has_sizes && (
                <VariantSelector
                  variants={p.variants}
                  value={variantId}
                  onPreview={(imageId) => {
                    const next = images.findIndex((i) => i.id === imageId);
                    if (next >= 0) selectImage(next);
                  }}
                  onChange={(id) => {
                    setVariantId(id);
                    setQuantity(1);
                    setError("");
                    const imageId = p.variants.find((v) => v.id === id)?.image_id;
                    const next = images.findIndex((i) => i.id === imageId);
                    if (next >= 0) selectImage(next);
                  }}
                />
              )}
              <p className="detail-stock" role="status">
                {p.has_sizes && !option
                  ? diffuser
                    ? "Select an available option"
                    : "Select a size"
                  : available === 0
                    ? "Out of stock"
                    : "In stock"}
              </p>
              <div className="detail-purchase">
                <div className="detail-quantity">
                  <button
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1 || !available}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    −
                  </button>
                  <input
                    aria-label="Quantity"
                    type="number"
                    min={1}
                    max={available || 1}
                    value={Math.min(quantity, available || 1)}
                    disabled={!available}
                    onChange={(e) =>
                      setQuantity(
                        Math.min(
                          available || 1,
                          Math.max(1, Math.floor(Number(e.target.value) || 1)),
                        ),
                      )
                    }
                  />
                  <button
                    aria-label="Increase quantity"
                    disabled={!available || quantity >= available}
                    onClick={() => setQuantity((q) => Math.min(available, q + 1))}
                  >
                    +
                  </button>
                </div>
                <button
                  className="detail-add"
                  disabled={busy || !option || !available}
                  onClick={() => void add()}
                >
                  {busy
                    ? "Adding…"
                    : `Add to bag${p.has_sizes && option ? ` — ${ghs(option.price)}` : ""}`}
                </button>
              </div>
              {error && <p role="alert">{error}</p>}
              {!diffuser && (
                <div className="detail-trust">
                  <div>
                    <MapPin size={16} />
                    <span>
                      Crafted & bottled
                      <br />
                      in Accra, Ghana
                    </span>
                  </div>
                  <div>
                    <Star size={16} />
                    <span>
                      Worn by icons,
                      <br />
                      loved globally
                    </span>
                  </div>
                  <div>
                    <Headphones size={16} />
                    <span>
                      48-hour
                      <br />
                      order support
                    </span>
                  </div>
                </div>
              )}
              {diffuser &&
                Object.entries(diffuserFields).map(([key, label]) => {
                  const content = p.cosmetic_details?.[key as keyof typeof diffuserFields];
                  return content ? <Accordion key={key} title={label} content={content} /> : null;
                })}
              <Accordion
                title="Authenticity & care"
                content={
                  p.care_instructions ||
                  (diffuser
                    ? "Follow the directions and care information on your product packaging. For product advice, contact customerservice@voixperfumes.com."
                    : storePolicies.care)
                }
              />
              <Accordion title="Shipping & delivery" content={storePolicies.shipping} />
              <Accordion title="Returns & refunds" content={storePolicies.returns} />
              <Accordion title="Shop with confidence" content={storePolicies.confidence} />
            </div>
          </div>
        </div>
      </main>
      {!diffuser && p.show_notes && (p.top_notes || p.heart_notes || p.base_notes) && (
        <section className="detail-composition">
          <div className="wrap">
            <p className="eyebrow">The composition</p>
            <h2>A fragrance, in layers.</h2>
            <div>
              {[
                ["Top notes", p.top_notes],
                ["Heart notes", p.heart_notes],
                ["Base notes", p.base_notes],
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <article key={label}>
                    <h3>{label}</h3>
                    <p>{value}</p>
                  </article>
                ))}
            </div>
          </div>
        </section>
      )}
      <Strip images={stripC} expandable />
      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="detail-lightbox">
          <DialogTitle className="sr-only">{p.name} — enlarged image</DialogTitle>
          <DialogDescription className="sr-only">
            Inspect the selected product image.
          </DialogDescription>
          <img src={images[current]?.image_url} alt={images[current]?.alt_text || p.name} />
        </DialogContent>
      </Dialog>
    </>
  );
}
export function ProductDetailPage({
  slug,
  initialProduct,
}: {
  slug: string;
  initialProduct: LiveProduct;
}) {
  const { data: store } = useStorePublic();
  const query = useQuery({
    queryKey: ["live-products", "detail", slug],
    queryFn: () => getProduct({ data: { slug } }),
    initialData: initialProduct,
    staleTime: 0,
    refetchInterval: 30000,
  });
  return (
    <>
      <AnnouncementBar />
      <Navbar activeParent={isDiffuser(initialProduct) ? "Room Diffusers" : "Fragrance"} />
      {query.isError ? (
        <main className="wrap py-24">
          <p role="alert">
            Product could not be refreshed.{" "}
            <button onClick={() => void query.refetch()}>Retry</button>
          </p>
        </main>
      ) : query.data ? (
        <Detail key={query.data.id} product={query.data} />
      ) : (
        <main className="wrap py-24">
          <h1>Product unavailable</h1>
          <Link to="/shop">Explore the collection</Link>
        </main>
      )}
      {store?.entries
        .filter((e) => e.section === "reviews" && e.data.product_id === query.data?.id)
        .map((e) => (
          <article key={e.id} className="wrap py-8">
            <h2 className="text-2xl">
              {e.data.reviewer} · {e.data.rating}/5
            </h2>
            <p className="mt-3 whitespace-pre-wrap">{e.detail}</p>
          </article>
        ))}
      <Footer />
    </>
  );
}
