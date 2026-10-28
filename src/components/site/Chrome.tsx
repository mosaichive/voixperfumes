import { diffuserCategories, categoryPath } from "@/lib/products/model";
import { NewsletterForm, StoreNotices, StoreTraffic } from "./StoreContent";
import { useStorePublic } from "@/lib/commerce/queries";
import { useCommerce } from "./StorefrontCommerce";
import "./scroll-motion.css";
import "./interaction-motion.css";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, ShoppingBag, Menu, X, MessageCircle } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { img } from "./data";

export function Monogram({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-label="VOIX"
    >
      <path d="M8 8l12 24L32 8" />
    </svg>
  );
}

export function AnnouncementBar({ message }: { message?: string } = {}) {
  const { data: store } = useStorePublic();
  const msgs = store?.settings.announcement
    ? [store.settings.announcement]
    : message
      ? [message]
      : [
          "Handcrafted in Accra, Ghana",
          "Perfumes & room diffusers",
          "Gift wrapping on every order",
        ];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (msgs.length < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % msgs.length), 4000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="bg-gold text-ink">
      <div className="wrap flex h-[30px] items-center justify-between eyebrow !text-[10px]">
        <span key={i} className="reveal">
          {msgs[i]}
        </span>
        <span className="hidden gap-8 sm:flex">
          <span>Shipping worldwide</span>
          <span>₵ GHS</span>
        </span>
      </div>
    </div>
  );
}

type NavChild = { l: string; to: string };
type NavItem = { l: string; to: string; children?: NavChild[] };

const nav: NavItem[] = [
  { l: "Home", to: "/" },
  {
    l: "Fragrance",
    to: "/shop",
    children: [
      { l: "For Her", to: "/women" },
      { l: "For Him", to: "/men" },
      { l: "Unisex", to: "/unisex" },
      { l: "Collections", to: "/collections" },
      { l: "Limited Editions", to: "/limited-editions" },
      { l: "Body Care", to: "/body-care" },
      { l: "Browse all fragrance", to: "/shop" },
    ],
  },
  {
    l: "Room Diffusers",
    to: "/room-diffusers",
    children: [
      ...diffuserCategories.map((l) => ({ l, to: categoryPath(l) })),
      { l: "New Arrivals", to: "/room-diffusers/new-arrivals" },
      { l: "Shop All Room Diffusers", to: "/room-diffusers/all" },
    ],
  },
  { l: "Contact", to: "/contact" },
  {
    l: "Discover",
    to: "/scent-finder",
    children: [
      { l: "Scent Finder", to: "/scent-finder" },
      { l: "The Perfumer", to: "/the-perfumer" },
      { l: "Leave a Review", to: "/reviews" },
      { l: "Track Your Order", to: "/track-order" },
      { l: "Faqs", to: "/faqs" },
    ],
  },
  { l: "Shop", to: "/shop" },
];

const navLink =
  "eyebrow relative flex items-center gap-1 py-1 text-gold-soft transition-colors duration-[250ms] hover:text-gold";
const underline = "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-gold";

function Dropdown({
  item,
  open,
  active,
  onOpen,
  onClose,
}: {
  item: NavItem;
  open: boolean;
  active?: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  return (
    <div
      className="relative"
      onMouseEnter={onOpen}
      onMouseLeave={onClose}
      onFocus={onOpen}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) onClose();
      }}
    >
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={open ? onClose : onOpen}
        className={`${navLink} ${open ? "text-gold" : ""} ${open || active ? underline : ""}`}
      >
        {item.l}
        <ChevronDown
          className={`h-3 w-3 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          strokeWidth={1.2}
        />
      </button>
      {/* pt bridges the hover gap between label and panel */}
      <div
        className={`absolute left-[-20px] top-full z-[60] pt-5 motion-dropdown ${open ? "is-open" : ""}`}
      >
        <ul
          role="menu"
          className="motion-dropdown-panel w-[270px] border border-line bg-ink-2 shadow-[0_8px_24px_-12px_var(--overlay)]"
        >
          {item.children!.map((c, index) => (
            <li
              key={c.l}
              style={{ "--item-index": index } as CSSProperties}
              role="none"
              className="border-b border-line-dark last:border-b-0"
            >
              <Link
                role="menuitem"
                to={c.to}
                onClick={onClose}
                className="relative flex h-11 items-center px-5 text-[13.5px] font-light text-cream/85 transition-all duration-200 before:absolute before:left-2.5 before:top-1/2 before:h-4 before:w-[2px] before:-translate-y-1/2 before:bg-gold before:opacity-0 before:transition-opacity before:duration-200 hover:bg-cream/[0.04] hover:text-gold hover:before:opacity-100 focus-visible:bg-cream/[0.04] focus-visible:text-gold focus-visible:outline-none focus-visible:before:opacity-100"
              >
                {c.l}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function Navbar({ activeParent }: { activeParent?: string } = {}) {
  const commerce = useCommerce();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openMenu = (l: string) => {
    if (timer.current) clearTimeout(timer.current);
    setMenu(l);
  };
  const closeMenu = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMenu(null), 140);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(null);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  return (
    <header className="sticky top-0 z-50 bg-ink text-gold-soft">
      <div className="wrap flex h-16 items-center justify-between">
        <Link to="/" className="text-gold-soft" aria-label="VOIX home">
          <Monogram />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-10 lg:flex">
          {nav.map((n) =>
            n.children ? (
              <Dropdown
                key={n.l}
                item={n}
                open={menu === n.l}
                active={activeParent === n.l}
                onOpen={() => openMenu(n.l)}
                onClose={closeMenu}
              />
            ) : (
              <Link
                key={n.l}
                to={n.to}
                activeOptions={{ exact: true }}
                className={navLink}
                activeProps={{ className: underline }}
                onMouseEnter={() => setMenu(null)}
              >
                {n.l}
              </Link>
            ),
          )}
          <div className="ml-4 flex items-center gap-6">
            <button
              onClick={commerce.openSearch}
              aria-label="Search"
              className="transition-colors duration-[250ms] hover:text-gold"
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.2} />
            </button>
            <button
              onClick={commerce.openBag}
              aria-label={`Shopping bag, ${commerce.count} items`}
              className="relative transition-colors duration-[250ms] hover:text-gold"
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.2} />
              {commerce.count > 0 && (
                <span
                  key={commerce.count}
                  className="d-badge absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] leading-none text-ink"
                >
                  {commerce.count}
                </span>
              )}
            </button>
          </div>
        </nav>
        <div className="flex items-center gap-5 lg:hidden">
          <button
            onClick={commerce.openBag}
            aria-label={`Shopping bag, ${commerce.count} items`}
            className="relative"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.2} />
            {commerce.count > 0 && (
              <span
                key={commerce.count}
                className="d-badge absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] leading-none text-ink"
              >
                {commerce.count}
              </span>
            )}
          </button>
          <button aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? (
              <X className="h-5 w-5" strokeWidth={1.2} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.2} />
            )}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line-dark lg:hidden">
          <nav aria-label="Mobile" className="wrap flex flex-col gap-5 py-6">
            {nav.map((n) =>
              n.children ? (
                <div key={n.l}>
                  <button
                    type="button"
                    aria-expanded={mobileGroup === n.l}
                    onClick={() => setMobileGroup(mobileGroup === n.l ? null : n.l)}
                    className="eyebrow flex items-center gap-1"
                  >
                    {n.l}
                    <ChevronDown
                      className={`h-3 w-3 transition-transform duration-200 ${mobileGroup === n.l ? "rotate-180" : ""}`}
                      strokeWidth={1.2}
                    />
                  </button>
                  <div
                    className={`mobile-dropdown ${mobileGroup === n.l ? "is-expanded" : ""}`}
                    inert={mobileGroup !== n.l}
                  >
                    <div>
                      <ul className="mt-4 flex flex-col gap-3 border-l border-line pl-4">
                        {n.children.map((c) => (
                          <li key={c.l}>
                            <Link
                              to={c.to}
                              onClick={() => setOpen(false)}
                              className="text-[13px] font-light text-cream/85"
                            >
                              {c.l}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <Link key={n.l} to={n.to} onClick={() => setOpen(false)} className="eyebrow">
                  {n.l}
                </Link>
              ),
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

export function Strip({
  images,
  h = "h-[300px] md:h-[340px]",
  expandable = false,
  speed = 80,
}: {
  images: (string | { src: string; alt: string; objectPosition?: string })[];
  h?: string;
  expandable?: boolean;
  speed?: number;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  useEffect(() => {
    const element = track.current;
    if (!element || expandable) return;
    const measure = () =>
      element.style.setProperty("--strip-duration", `${element.scrollWidth / 2 / speed}s`);
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    const observer = new IntersectionObserver(([entry]) => {
      element.style.animationPlayState = entry?.isIntersecting ? "running" : "paused";
    });
    observer.observe(element);
    return () => {
      resize.disconnect();
      observer.disconnect();
    };
  }, [expandable, speed, images.length]);
  return (
    <div
      className={`${expandable ? "voix-gallery" : "voix-strip"} ${h}`}
      aria-label="VOIX editorial gallery"
    >
      <div ref={track} className="voix-strip__track">
        {(expandable ? [0] : [0, 1]).map((copy) => (
          <div className="voix-strip__group" key={copy} aria-hidden={copy === 1 ? true : undefined}>
            {images.map((src, i) => (
              <div
                key={i}
                className={`voix-strip__tile ${expanded === i ? "is-expanded" : ""}`}
                onMouseEnter={expandable ? () => setExpanded(i) : undefined}
                onMouseLeave={expandable ? () => setExpanded(null) : undefined}
                role={expandable ? "button" : undefined}
                tabIndex={expandable ? 0 : undefined}
                aria-label={expandable ? `Expand editorial image ${i + 1}` : undefined}
                aria-expanded={expandable ? expanded === i : undefined}
                onClick={expandable ? () => setExpanded(expanded === i ? null : i) : undefined}
                onKeyDown={
                  expandable
                    ? (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setExpanded(expanded === i ? null : i);
                        }
                        if (event.key === "Escape") setExpanded(null);
                      }
                    : undefined
                }
              >
                <img src={typeof src === "string" ? src : src.src} alt={copy === 0 ? (typeof src === "string" ? "VOIX editorial" : src.alt) : ""} style={typeof src === "string" ? undefined : { objectPosition: src.objectPosition }} loading="lazy" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function NewsletterModal() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (localStorage.getItem("my-popup")) return;
    const t = setTimeout(() => setOpen(true), 6000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!open) return;
    ref.current?.focus();
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  const close = () => {
    setOpen(false);
    localStorage.setItem("my-popup", "1");
  };
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-overlay p-4 reveal"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="nl-title"
        onClick={(e) => e.stopPropagation()}
        className="pattern relative w-full max-w-[680px] bg-cream px-8 py-14 text-center sm:px-20"
      >
        <button
          aria-label="Close"
          onClick={close}
          className="absolute right-4 top-4 text-foreground"
        >
          <X className="h-5 w-5" strokeWidth={1.2} />
        </button>
        <p className="eyebrow text-gold">From the house of VOIX</p>
        <h2 id="nl-title" className="mt-3 text-5xl sm:text-6xl">
          Stay in the know
        </h2>
        <NewsletterForm popup />
        <p className="mt-4 text-xs text-muted-foreground">
          Discover new perfumes, room diffusers and offers.
        </p>
      </div>
    </div>
  );
}

export function ChatButton() {
  const { data } = useStorePublic();
  return (
    <a
      href={`https://wa.me/${(data?.settings.phone ?? "+233544909011").replace(/\D/g, "")}`}
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-gold text-ink transition-transform hover:scale-105"
    >
      <MessageCircle className="h-5 w-5" strokeWidth={1.4} />
    </a>
  );
}

export function Footer({ marqueeSeparator = "✦" }: { marqueeSeparator?: string } = {}) {
  const { data: store } = useStorePublic();
  const cols: [string, [string, string][]][] = [
    [
      "Perfumes & Home",
      [
        ["Room Diffusers", "/room-diffusers"],
        ["For Her", "/women"],
        ["For Him", "/men"],
        ["Unisex", "/unisex"],
        ["Discovery", "/collections"],
        ["All Collections", "/collections"],
      ],
    ],
    [
      "The House",
      [
        ["Homepage", "/"],
        ["Our Story", "/the-perfumer"],
        ["The Perfumer", "/the-perfumer"],
        ["Our Locations", "/contact"],
        ["Our Gallery", "/"],
      ],
    ],
    [
      "Client Care",
      [
        ["Contact Us", "/contact"],
        ["Track Your Order", "/track-order"],
        ["Write A Review", "/reviews"],
        ["Send Feedback", "/contact"],
        ["FAQs", "/faqs"],
      ],
    ],
    [
      "Stay Connected",
      [
        ["Instagram", "https://instagram.com"],
        ["Facebook", "https://facebook.com"],
        ["Twitter/X", "https://x.com"],
        ["TikTok", "https://tiktok.com"],
      ],
    ],
  ];
  const word = `VOIX ${marqueeSeparator} `;
  return (
    <>
      <StoreTraffic />
      <StoreNotices />
      <footer className="overflow-hidden bg-ink text-gold-soft">
        <div className="wrap grid gap-14 pb-14 pt-24 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <Monogram className="h-9 w-9" />
            <p className="mt-8 max-w-sm font-serif text-xl leading-snug text-cream">
              Subscribe to Our Newsletter for the Latest Updates On Products &amp; New Releases
            </p>
            <NewsletterForm />
            <a
              className="mt-4 block text-sm"
              href={`mailto:${store?.settings.email ?? "shop@voixperfumes.com"}`}
            >
              {store?.settings.email ?? "shop@voixperfumes.com"}
            </a>
          </div>
          <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
            {cols.map(([t, ls]) => (
              <div key={t}>
                <h3 className="eyebrow font-sans text-gold">{t}</h3>
                <ul className="mt-6 space-y-3 text-[13px] font-light">
                  {ls.map(([l, to]) => (
                    <li key={l}>
                      {to.startsWith("http") ? (
                        <a
                          href={to}
                          target="_blank"
                          rel="noreferrer"
                          className="transition-colors hover:text-cream"
                        >
                          {l}
                        </a>
                      ) : (
                        <Link to={to} className="transition-colors hover:text-cream">
                          {l}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="wrap flex flex-wrap gap-6 py-6">
          {store?.entries
            .filter((e) => e.section === "pages" || e.section === "blog")
            .map((e) => (
              <a
                key={e.id}
                href={`/${e.section === "blog" ? "journal" : "pages"}/${e.data.slug}`}
                className="text-sm"
              >
                {e.name}
              </a>
            ))}
        </div>
        <div className="wrap">
          <div className="border-t border-line-dark" />
        </div>
        <div className="py-10" aria-hidden>
          <div className="animate-marquee flex w-max whitespace-nowrap font-sans text-[80px] font-light uppercase leading-none tracking-[0.04em] text-gold md:text-[110px]">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="pr-8">
                {word}
              </span>
            ))}
          </div>
        </div>
        <div className="wrap flex flex-col justify-between gap-3 border-t border-line-dark py-6 text-[11px] tracking-wider sm:flex-row">
          <div className="flex gap-6">
            <Link to="/faqs">Privacy Policy</Link>
            <Link to="/faqs">Terms Of Service</Link>
          </div>
          <span>© 2026 VOIX. All rights reserved.</span>
        </div>
      </footer>
    </>
  );
}

export { img };
