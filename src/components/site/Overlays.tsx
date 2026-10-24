import "./overlays.css";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search, Minus, Plus, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { useProducts } from "@/lib/products/queries";
import { productPath, matchesProductSearch } from "@/lib/products/model";
import { cartKey, type CartLine } from "@/lib/products/cart";
const cedi = (n: number) =>
  `GHS ${n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const cats = [
  ["For Him", "/men"],
  ["For Her", "/women"],
  ["Unisex", "/unisex"],
  ["Body Care", "/body-care"],
  ["Discovery Sets", "/collections"],
] as const;
function SearchOverlay({ open, close }: { open: boolean; close: () => void }) {
  const [q, setQ] = useState("");
  const catalog = useProducts();
  const query = q.trim().toLowerCase();
  const results = query ? (catalog.data ?? []).filter((p) => matchesProductSearch(p, query)) : [];
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        if (!v) close();
        else setQ("");
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="ov-backdrop" />
        <Dialog.Content className="ov-search border border-line-dark bg-ink text-cream">
          <Dialog.Title className="sr-only">Search fragrances</Dialog.Title>
          <Dialog.Description className="sr-only">
            Find a product or browse a collection.
          </Dialog.Description>
          <div className="flex items-center gap-4 border-b border-gold/60 px-7 py-6">
            <Search className="h-4 w-4 shrink-0 text-gold" strokeWidth={1.4} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="What are you looking for?"
              aria-label="Search fragrances"
              className="min-w-0 flex-1 bg-transparent font-serif text-[clamp(22px,2.2vw,32px)] text-cream outline-none placeholder:text-cream/50"
            />
            <Dialog.Close aria-label="Close search" className="text-cream/60 hover:text-cream">
              <X className="h-5 w-5" strokeWidth={1.2} />
            </Dialog.Close>
          </div>
          <div className="px-7 py-7">
            {catalog.isPending ? (
              <p>Loading fragrances…</p>
            ) : catalog.isError ? (
              <p>
                Search could not load. <button onClick={() => void catalog.refetch()}>Retry</button>
              </p>
            ) : query ? (
              results.length ? (
                <ul className="space-y-3">
                  {results.map((p) => (
                    <li key={p.id}>
                      <Link
                        to={productPath(p.slug)}
                        onClick={close}
                        className="flex w-full items-center gap-4 text-left hover:text-gold"
                      >
                        <img
                          src={p.primary_image_url}
                          alt=""
                          loading="lazy"
                          className="h-14 w-11 bg-porcelain object-contain"
                        />
                        <span className="flex-1">
                          <span className="block font-serif text-lg">{p.name}</span>
                          <span className="eyebrow !text-[9px] text-gold-soft/70">
                            {p.category}
                          </span>
                        </span>
                        <span className="text-[13px] text-gold-soft">
                          {cedi(p.price)}
                          {p.max_price ? ` – ${cedi(p.max_price)}` : ""}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gold-soft/70">No fragrances found.</p>
              )
            ) : (
              <>
                <p className="eyebrow !text-[10px] !tracking-[0.35em] text-gold-soft/60">
                  Browse the house
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {cats.map(([label, to]) => (
                    <Link
                      key={to}
                      to={to}
                      onClick={close}
                      className="eyebrow border border-gold/40 px-4 py-2.5 !text-[10px] text-gold-soft transition-colors duration-200 hover:border-gold hover:bg-gold hover:text-ink"
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
          <div className="flex justify-between border-t border-line-dark px-7 py-4 eyebrow !text-[9px] text-gold-soft/50">
            <Link to="/shop" onClick={close}>
              Browse all fragrances
            </Link>
            <span>Esc to close</span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
type Props = {
  bag: boolean;
  search: boolean;
  closeBag: () => void;
  closeSearch: () => void;
  lines: CartLine[];
  busy: boolean;
  loading: boolean;
  failed: boolean;
  error: string;
  retry: () => void;
  changeQuantity: (item: CartLine, next: number) => Promise<void>;
  remove: (item: CartLine) => void;
};
export function Overlays(p: Props) {
  return (
    <>
      <SearchOverlay open={p.search} close={p.closeSearch} />
      <Dialog.Root
        open={p.bag}
        onOpenChange={(v) => {
          if (!v) p.closeBag();
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="ov-backdrop" />
          <Dialog.Content className="ov-cart flex flex-col bg-cream text-foreground">
            <Dialog.Description className="sr-only">
              Your selected VOIX fragrances.
            </Dialog.Description>
            <div className="flex h-[70px] shrink-0 items-center justify-between border-b border-foreground/15 px-7">
              <Dialog.Title className="eyebrow">
                Your cart ({p.lines.reduce((n, i) => n + i.quantity, 0)})
              </Dialog.Title>
              <Dialog.Close aria-label="Close cart">
                <X className="h-5 w-5" strokeWidth={1.2} />
              </Dialog.Close>
            </div>
            {p.loading ? (
              <p className="p-7">Loading your bag…</p>
            ) : p.failed ? (
              <p className="p-7" role="alert">
                Your bag could not load. <button onClick={p.retry}>Retry</button>
              </p>
            ) : p.lines.length ? (
              <>
                <ul className="min-h-0 flex-1 overflow-y-auto px-7">
                  {p.lines.map((i) => (
                    <li key={cartKey(i)} className="flex gap-4 border-b border-foreground/10 py-5">
                      {i.primary_image && (
                        <img
                          src={i.primary_image}
                          alt=""
                          className="h-20 w-16 bg-porcelain object-contain"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <Link
                          to={productPath(i.slug)}
                          onClick={p.closeBag}
                          className="font-serif text-lg leading-tight"
                        >
                          {i.name}
                        </Link>
                        {i.shade_name && <p className="text-[12px]">Shade: {i.shade_name}</p>}
                        {i.size_label && <p className="mt-1 text-[12px]">{i.size_label}</p>}
                        <p className="mt-1 text-[12px] text-muted-foreground">
                          {cedi(i.unit_price)}
                        </p>
                        {!i.available && <p className="text-xs">Unavailable in this quantity</p>}
                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center border border-foreground/25">
                            <button
                              type="button"
                              aria-label={`Decrease ${i.name} ${i.size_label}`}
                              disabled={p.busy}
                              onClick={() => void p.changeQuantity(i, i.quantity - 1)}
                              className="px-2 py-1 disabled:opacity-40"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-7 text-center text-[13px]">{i.quantity}</span>
                            <button
                              type="button"
                              aria-label={`Increase ${i.name} ${i.size_label}`}
                              disabled={p.busy || i.quantity >= i.stock}
                              onClick={() => void p.changeQuantity(i, i.quantity + 1)}
                              className="px-2 py-1 disabled:opacity-40"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            disabled={p.busy}
                            onClick={() => p.remove(i)}
                            className="eyebrow !text-[9px] text-muted-foreground underline hover:text-foreground"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="shrink-0 border-t border-foreground/15 px-7 py-6">
                  {p.error && <p role="alert">{p.error}</p>}
                  <div className="flex justify-between eyebrow">
                    <span>Subtotal</span>
                    <span>{cedi(p.lines.reduce((n, i) => n + i.quantity * i.unit_price, 0))}</span>
                  </div>
                  <Link
                    to="/checkout"
                    onClick={p.closeBag}
                    className="btn btn-gold mt-5 h-12 w-full"
                  >
                    Checkout
                  </Link>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-6 px-7 text-center">
                <p className="font-serif text-3xl">Your cart is empty.</p>
                <Link
                  to="/shop"
                  onClick={p.closeBag}
                  className="btn btn-outline-dark transition-colors duration-200"
                >
                  Explore the collection
                </Link>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
