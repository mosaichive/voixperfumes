import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useProducts } from "@/lib/products/queries";
import { quoteCart } from "@/lib/products/api";
import {
  cartSelection,
  cartKey,
  resolveCart,
  type CartSelection,
  type CartLine,
} from "@/lib/products/cart";
import { productPath } from "@/lib/products/model";
import "./commerce.css";
export const ghs = (n: number) =>
  `GHS ${n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
type Commerce = {
  add: (product_id: string, variant_id?: string | null, quantity?: number) => Promise<void>;
  openBag: () => void;
  openSearch: () => void;
  count: number;
};
const Context = createContext<Commerce | null>(null);
export function useCommerce() {
  const value = useContext(Context);
  if (!value) throw new Error("Storefront provider missing");
  return value;
}
export function StorefrontCommerce({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartSelection[]>([]),
    [ready, setReady] = useState(false),
    [bag, setBag] = useState(false),
    [search, setSearch] = useState(false),
    [term, setTerm] = useState("");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const catalog = useProducts();
  useEffect(() => {
    try {
      const parsed = cartSelection
        .array()
        .max(100)
        .safeParse(JSON.parse(localStorage.getItem("voix-bag-v1") ?? "[]"));
      if (parsed.success) setItems(parsed.data);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem("voix-bag-v1", JSON.stringify(items));
      } catch {}
  }, [items, ready]);
  const lines: CartLine[] = resolveCart(catalog.data ?? [], items);
  async function add(product_id: string, variant_id: string | null = null, quantity = 1) {
    if (lock.current) throw new Error("Please wait for your bag to update.");
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const key = cartKey({ product_id, variant_id }),
        existing = items.find((i) => cartKey(i) === key);
      const next = [
        ...items.filter((i) => cartKey(i) !== key),
        { product_id, variant_id, quantity: (existing?.quantity ?? 0) + quantity },
      ];
      const checked = await quoteCart({ data: next });
      const added = checked.find((i) => cartKey(i) === key);
      if (!added?.available)
        throw new Error(
          "That quantity is no longer available. Refresh and choose an available option.",
        );
      setItems(next);
      setBag(true);
      void catalog.refetch();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function quantity(item: CartLine, next: number) {
    if (next < 1 || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const updated = items.map((i) =>
        cartKey(i) === cartKey(item) ? { ...i, quantity: next } : i,
      );
      const checked = await quoteCart({ data: updated });
      if (!checked.find((i) => cartKey(i) === cartKey(item))?.available)
        throw new Error("Requested quantity is unavailable.");
      setItems(updated);
      void catalog.refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Bag could not update.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Context.Provider
      value={{
        add,
        openBag: () => {
          setBag(true);
          void catalog.refetch();
        },
        openSearch: () => setSearch(true),
        count: items.reduce((n, i) => n + i.quantity, 0),
      }}
    >
      {children}
      <Dialog open={bag} onOpenChange={setBag}>
        <DialogContent className="voix-bag translate-x-0 translate-y-0">
          <DialogHeader>
            <DialogTitle>Your bag</DialogTitle>
            <DialogDescription>Your selected VOIX fragrances.</DialogDescription>
          </DialogHeader>
          <div className="voix-bag-lines">
            {catalog.isPending ? (
              <p>Loading your bag…</p>
            ) : catalog.isError ? (
              <p role="alert">
                Your bag could not be refreshed.{" "}
                <button onClick={() => void catalog.refetch()}>Retry</button>
              </p>
            ) : !lines.length ? (
              <p>Your bag is empty.</p>
            ) : (
              lines.map((item) => (
                <article key={cartKey(item)}>
                  {item.primary_image && <img src={item.primary_image} alt={item.name} />}
                  <div>
                    <Link to={productPath(item.slug)} onClick={() => setBag(false)}>
                      {item.name}
                    </Link>
                    {item.size_label && <p>{item.size_label}</p>}
                    <p>{ghs(item.unit_price)}</p>
                    {!item.available && <small>Unavailable in this quantity</small>}
                    <div className="bag-quantity">
                      <button
                        disabled={busy || item.quantity <= 1}
                        onClick={() => void quantity(item, item.quantity - 1)}
                        aria-label={`Decrease ${item.name}`}
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        disabled={busy || item.quantity >= item.stock}
                        onClick={() => void quantity(item, item.quantity + 1)}
                        aria-label={`Increase ${item.name}`}
                      >
                        +
                      </button>
                    </div>
                    <button
                      className="bag-remove"
                      disabled={busy}
                      onClick={() => setItems((i) => i.filter((v) => cartKey(v) !== cartKey(item)))}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
          {error && <p role="alert">{error}</p>}
          {!!lines.length && !catalog.isError && (
            <div className="bag-total">
              <span>Subtotal</span>
              <strong>{ghs(lines.reduce((sum, i) => sum + i.unit_price * i.quantity, 0))}</strong>
            </div>
          )}
          <Link className="btn btn-gold" to="/shop" onClick={() => setBag(false)}>
            Continue shopping
          </Link>
        </DialogContent>
      </Dialog>
      <Dialog open={search} onOpenChange={setSearch}>
        <DialogContent className="voix-search">
          <DialogHeader>
            <DialogTitle>Find your fragrance</DialogTitle>
            <DialogDescription>Search the VOIX collection.</DialogDescription>
          </DialogHeader>
          <input
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search fragrances…"
            aria-label="Search fragrances"
          />
          <div className="voix-search-results">
            {catalog.isPending ? (
              <p>Loading fragrances…</p>
            ) : catalog.isError ? (
              <p>
                Search is temporarily unavailable.{" "}
                <button onClick={() => void catalog.refetch()}>Retry</button>
              </p>
            ) : (
              (catalog.data ?? [])
                .filter((p) =>
                  `${p.name} ${p.category} ${p.fragrance_type} ${p.description}`
                    .toLowerCase()
                    .includes(term.toLowerCase()),
                )
                .map((p) => (
                  <Link key={p.id} to={productPath(p.slug)} onClick={() => setSearch(false)}>
                    <img src={p.primary_image_url} alt="" />
                    <span>
                      {p.name}
                      <small>
                        {p.category} · {ghs(p.price)}
                      </small>
                    </span>
                    <span>→</span>
                  </Link>
                ))
            )}
            {!catalog.isPending &&
              !catalog.isError &&
              !(catalog.data ?? []).some((p) =>
                `${p.name} ${p.category} ${p.fragrance_type} ${p.description}`
                  .toLowerCase()
                  .includes(term.toLowerCase()),
              ) && <p>No fragrances found.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </Context.Provider>
  );
}
