import "./overlays.css";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Search, X, Minus, Plus } from "lucide-react";
import { useCatalog } from "@/lib/products/queries";

/* ---------- tiny shared store: which overlay is open + persisted cart ---------- */
export type CartItem = { name: string; price: number; image: string; qty: number };
type State = { overlay: "search" | "cart" | null; cart: CartItem[] };
let state: State = { overlay: null, cart: [] };
const subs = new Set<() => void>();
const set = (s: Partial<State>) => {
  state = { ...state, ...s };
  if (s.cart && typeof window !== "undefined") localStorage.setItem("voix-cart", JSON.stringify(state.cart));
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };
const empty: State = { overlay: null, cart: [] };
export const useStore = () => useSyncExternalStore(subscribe, () => state, () => empty);

export const openOverlay = (o: State["overlay"]) => set({ overlay: o });
export const addToCart = (p: { name: string; min: number; image: string }) => {
  const cur = state.cart.find((i) => i.name === p.name);
  set({ cart: cur ? state.cart.map((i) => (i === cur ? { ...i, qty: i.qty + 1 } : i)) : [...state.cart, { name: p.name, price: p.min, image: p.image, qty: 1 }] });
};
const setQty = (name: string, qty: number) => set({ cart: qty < 1 ? state.cart.filter((i) => i.name !== name) : state.cart.map((i) => (i.name === name ? { ...i, qty } : i)) });

const cedi = (n: number) => `GHS ${n.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

/** Keeps a panel mounted during its close animation. */
function usePresence(open: boolean, ms: number) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) { setMounted(true); return; }
    const t = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(t);
  }, [open, ms]);
  return mounted;
}

/** Scroll lock, Esc, focus trap, focus restore. */
function useModal(open: boolean, panel: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const y = window.scrollY;
    document.body.style.overflow = "hidden";
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") openOverlay(null);
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>("a,button,input");
        if (!f.length) return;
        const a = f[0]!, b = f[f.length - 1]!;
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); }
        else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); }
      }
    };
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; window.scrollTo(0, y); prev?.focus(); };
  }, [open, panel]);
}

const cats = [["For Him", "/men"], ["For Her", "/women"], ["Unisex", "/unisex"], ["Body Care", "/body-care"], ["Discovery Sets", "/collections"]] as const;

function SearchOverlay({ open }: { open: boolean }) {
  const mounted = usePresence(open, 200);
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const nav = useNavigate();
  const { data: catalog } = useCatalog();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  useModal(open, panel);
  useEffect(() => { if (open) { setQ(""); setQuery(""); setTimeout(() => input.current?.focus(), 10); } }, [open]);
  useEffect(() => { const t = setTimeout(() => setQuery(q.trim().toLowerCase()), 200); return () => clearTimeout(t); }, [q]);
  if (!mounted) return null;
  const results = query ? catalog.filter((p) => `${p.name} ${p.category} ${p.badge}`.toLowerCase().includes(query)).slice(0, 6) : [];
  const go = (to: string) => { openOverlay(null); nav({ to }); window.scrollTo(0, 0); };
  return (
    <div className={`ov-backdrop ${open ? "is-open" : ""}`} onClick={() => openOverlay(null)}>
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Search" onClick={(e) => e.stopPropagation()} className={`ov-search ${open ? "is-open" : ""} border border-line-dark bg-ink text-cream`}>
        <form className="flex items-center gap-4 border-b border-gold/60 px-7 py-6" onSubmit={(e) => { e.preventDefault(); go("/shop"); }}>
          <Search className="h-4 w-4 shrink-0 text-gold" strokeWidth={1.4} />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="What are you looking for?" aria-label="Search fragrances" className="min-w-0 flex-1 bg-transparent font-serif text-[clamp(22px,2.2vw,32px)] text-cream outline-none placeholder:text-cream/50" />
          <button type="button" aria-label="Close search" onClick={() => openOverlay(null)} className="text-cream/60 hover:text-cream"><X className="h-5 w-5" strokeWidth={1.2} /></button>
        </form>
        <div className="px-7 py-7">
          {query ? (
            results.length ? (
              <ul className="space-y-3">
                {results.map((p) => (
                  <li key={p.name}>
                    <button type="button" onClick={() => go(p.tags.includes("Women") ? "/women" : p.tags.includes("Men") ? "/men" : "/shop")} className="flex w-full items-center gap-4 text-left hover:text-gold">
                      <img src={p.image} alt="" className="h-14 w-11 bg-porcelain object-contain" />
                      <span className="flex-1"><span className="block font-serif text-lg">{p.name}</span><span className="eyebrow !text-[9px] text-gold-soft/70">{p.category}</span></span>
                      <span className="text-[13px] text-gold-soft">{cedi(p.min)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-gold-soft/70">No fragrances found.</p>
          ) : (
            <>
              <p className="eyebrow !text-[10px] !tracking-[0.35em] text-gold-soft/60">Browse the house</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {cats.map(([l, to]) => <button key={l} type="button" onClick={() => go(to)} className="eyebrow border border-gold/40 px-4 py-2.5 !text-[10px] text-gold-soft transition-colors duration-200 hover:border-gold hover:bg-gold hover:text-ink">{l}</button>)}
              </div>
            </>
          )}
        </div>
        <div className="flex justify-between border-t border-line-dark px-7 py-4 eyebrow !text-[9px] text-gold-soft/50"><span>Enter to see all</span><span>Esc to close</span></div>
      </div>
    </div>
  );
}

function CartDrawer({ open, items }: { open: boolean; items: CartItem[] }) {
  const mounted = usePresence(open, 300);
  const panel = useRef<HTMLDivElement>(null);
  const nav = useNavigate();
  useModal(open, panel);
  useEffect(() => { if (open) setTimeout(() => panel.current?.querySelector<HTMLElement>("button")?.focus(), 10); }, [open]);
  if (!mounted) return null;
  const count = items.reduce((n, i) => n + i.qty, 0);
  const total = items.reduce((n, i) => n + i.qty * i.price, 0);
  return (
    <div className={`ov-backdrop ${open ? "is-open" : ""}`} onClick={() => openOverlay(null)}>
      <aside ref={panel} role="dialog" aria-modal="true" aria-label="Your cart" onClick={(e) => e.stopPropagation()} className={`ov-cart ${open ? "is-open" : ""} flex flex-col bg-cream text-foreground`}>
        <div className="flex h-[70px] items-center justify-between border-b border-foreground/15 px-7">
          <p className="eyebrow">Your cart ({count})</p>
          <button type="button" aria-label="Close cart" onClick={() => openOverlay(null)}><X className="h-5 w-5" strokeWidth={1.2} /></button>
        </div>
        {items.length ? (
          <>
            <ul className="flex-1 overflow-y-auto px-7">
              {items.map((i) => (
                <li key={i.name} className="flex gap-4 border-b border-foreground/10 py-5">
                  <img src={i.image} alt="" className="h-20 w-16 bg-porcelain object-contain" />
                  <div className="flex-1">
                    <p className="font-serif text-lg leading-tight">{i.name}</p>
                    <p className="mt-1 text-[12px] text-muted-foreground">{cedi(i.price)}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center border border-foreground/25">
                        <button type="button" aria-label="Decrease" onClick={() => setQty(i.name, i.qty - 1)} className="px-2 py-1"><Minus className="h-3 w-3" /></button>
                        <span className="w-7 text-center text-[13px]">{i.qty}</span>
                        <button type="button" aria-label="Increase" onClick={() => setQty(i.name, i.qty + 1)} className="px-2 py-1"><Plus className="h-3 w-3" /></button>
                      </div>
                      <button type="button" onClick={() => setQty(i.name, 0)} className="eyebrow !text-[9px] text-muted-foreground underline hover:text-foreground">Remove</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-foreground/15 px-7 py-6">
              <div className="flex justify-between eyebrow"><span>Subtotal</span><span>{cedi(total)}</span></div>
              <button type="button" className="btn btn-gold mt-5 h-12 w-full">Checkout</button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-7 text-center">
            <p className="font-serif text-3xl">Your cart is empty.</p>
            <Link to="/shop" onClick={() => { openOverlay(null); nav({ to: "/shop" }); }} className="btn btn-outline-dark transition-colors duration-200">Explore the collection</Link>
          </div>
        )}
      </aside>
    </div>
  );
}

export function Overlays() {
  const s = useStore();
  useEffect(() => {
    try { const c = JSON.parse(localStorage.getItem("voix-cart") ?? "[]"); if (Array.isArray(c) && c.length) set({ cart: c }); } catch { /* ignore */ }
  }, []);
  return (
    <>
      <SearchOverlay open={s.overlay === "search"} />
      <CartDrawer open={s.overlay === "cart"} items={s.cart} />
    </>
  );
}
