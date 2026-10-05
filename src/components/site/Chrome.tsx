import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, ShoppingBag, Menu, X, MessageCircle } from "lucide-react";
import { img } from "./data";

export function Monogram({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" stroke="currentColor" strokeWidth="1.4" aria-label="Maison Yusif">
      <path d="M6 32V8l8 12 8-12v24" />
      <path d="M22 8l6 10 6-10M28 18v14" />
    </svg>
  );
}

export function AnnouncementBar() {
  const msgs = ["Handcrafted in Accra, Ghana", "Small-batch niche perfumery", "Gift wrapping on every order"];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % msgs.length), 4000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="bg-gold text-ink">
      <div className="wrap flex h-[30px] items-center justify-between eyebrow !text-[10px]">
        <span key={i} className="reveal">{msgs[i]}</span>
        <span className="hidden gap-8 sm:flex"><span>Shipping worldwide</span><span>$ USD</span></span>
      </div>
    </div>
  );
}

const nav = [
  { l: "Home", active: true },
  { l: "Fragrance", dd: true },
  { l: "Contact" },
  { l: "Discover", dd: true },
  { l: "Shop" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 bg-ink text-gold-soft">
      <div className="wrap flex h-16 items-center justify-between">
        <a href="/" className="text-gold-soft"><Monogram /></a>
        <nav className="hidden items-center gap-10 lg:flex">
          {nav.map((n) => (
            <a key={n.l} href="#" className={`eyebrow flex items-center gap-1 py-1 transition-colors hover:text-cream ${n.active ? "border-b border-gold" : ""}`}>
              {n.l}{n.dd && <ChevronDown className="h-3 w-3" strokeWidth={1.2} />}
            </a>
          ))}
          <div className="ml-4 flex items-center gap-6">
            <button aria-label="Search"><Search className="h-4 w-4" strokeWidth={1.2} /></button>
            <button aria-label="Shopping bag"><ShoppingBag className="h-4 w-4" strokeWidth={1.2} /></button>
          </div>
        </nav>
        <div className="flex items-center gap-5 lg:hidden">
          <button aria-label="Shopping bag"><ShoppingBag className="h-4 w-4" strokeWidth={1.2} /></button>
          <button aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X className="h-5 w-5" strokeWidth={1.2} /> : <Menu className="h-5 w-5" strokeWidth={1.2} />}</button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line-dark lg:hidden">
          <div className="wrap flex flex-col gap-5 py-6">
            {nav.map((n) => <a key={n.l} href="#" className="eyebrow">{n.l}</a>)}
          </div>
        </div>
      )}
    </header>
  );
}

export function Strip({ images, h = "h-[300px] md:h-[340px]" }: { images: string[]; h?: string }) {
  return (
    <div className={`flex overflow-x-auto ${h}`}>
      {images.map((src, i) => (
        <div key={i} className="h-full min-w-[45%] flex-1 overflow-hidden sm:min-w-[30%] md:min-w-0">
          <img src={src} alt="Maison Yusif editorial" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]" />
        </div>
      ))}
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
  const close = () => { setOpen(false); localStorage.setItem("my-popup", "1"); };
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-overlay p-4 reveal" onClick={close}>
      <div role="dialog" aria-modal="true" aria-labelledby="nl-title" onClick={(e) => e.stopPropagation()} className="pattern relative w-full max-w-[680px] bg-cream px-8 py-14 text-center sm:px-20">
        <button aria-label="Close" onClick={close} className="absolute right-4 top-4 text-foreground"><X className="h-5 w-5" strokeWidth={1.2} /></button>
        <p className="eyebrow text-gold">On your first order</p>
        <h2 id="nl-title" className="mt-3 text-5xl sm:text-6xl">Get 5% OFF</h2>
        <form className="mt-8 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); close(); }}>
          <input ref={ref} required placeholder="First Name" className="h-12 border border-foreground/30 bg-paper px-4 text-sm outline-none focus:border-gold" />
          <input required type="email" placeholder="Email" className="h-12 border border-foreground/30 bg-paper px-4 text-sm outline-none focus:border-gold" />
          <button className="btn btn-gold mt-2 h-12 w-full">Get coupon now</button>
        </form>
        <p className="mt-4 text-xs text-muted-foreground">This popup shows only one time — get this offer now.</p>
      </div>
    </div>
  );
}

export function ChatButton() {
  return (
    <a href="https://wa.me/" aria-label="Chat on WhatsApp" className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-gold text-ink transition-transform hover:scale-105">
      <MessageCircle className="h-5 w-5" strokeWidth={1.4} />
    </a>
  );
}

export function Footer() {
  const cols = [
    ["Fragrances", ["For Her", "For Him", "Unisex", "Discovery", "All Collections"]],
    ["The Maison", ["Homepage", "Our Story", "The Perfumer", "Our Locations", "Our Gallery"]],
    ["Client Care", ["Contact Us", "Track Your Order", "Write A Review", "Send Feedback", "FAQs"]],
    ["Stay Connected", ["Instagram", "Facebook", "Twitter/X", "TikTok"]],
  ] as const;
  const word = "Maison Yusif ✦ ";
  return (
    <footer className="overflow-hidden bg-ink text-gold-soft">
      <div className="wrap grid gap-14 pb-14 pt-24 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <Monogram className="h-9 w-9" />
          <p className="mt-8 max-w-sm font-serif text-xl leading-snug text-cream">Subscribe to Our Newsletter for the Latest Updates On Products &amp; New Releases</p>
          <form className="mt-6 max-w-sm" onSubmit={(e) => e.preventDefault()}>
            <input type="email" placeholder="Email" aria-label="Email" className="h-11 w-full border-b border-line-dark bg-transparent text-sm text-cream outline-none placeholder:text-gold-soft/60 focus:border-gold" />
            <button className="btn btn-gold mt-5">Subscribe</button>
          </form>
        </div>
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
          {cols.map(([t, ls]) => (
            <div key={t}>
              <h3 className="eyebrow font-sans text-gold">{t}</h3>
              <ul className="mt-6 space-y-3 text-[13px] font-light">
                {ls.map((l) => <li key={l}><a href="#" className="transition-colors hover:text-cream">{l}</a></li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="wrap"><div className="border-t border-line-dark" /></div>
      <div className="py-10" aria-hidden>
        <div className="animate-marquee flex w-max whitespace-nowrap font-sans text-[80px] font-light uppercase leading-none tracking-[0.04em] text-gold md:text-[110px]">
          {Array.from({ length: 8 }).map((_, i) => <span key={i} className="pr-8">{word}</span>)}
        </div>
      </div>
      <div className="wrap flex flex-col justify-between gap-3 border-t border-line-dark py-6 text-[11px] tracking-wider sm:flex-row">
        <div className="flex gap-6"><a href="#">Privacy Policy</a><a href="#">Terms Of Service</a></div>
        <span>© 2026 Maison Yusif. All rights reserved.</span>
      </div>
    </footer>
  );
}

export { img };
