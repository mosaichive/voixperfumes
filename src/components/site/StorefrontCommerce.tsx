import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { Overlays } from "./Overlays";
import { useProducts } from "@/lib/products/queries";
import { quoteCart } from "@/lib/products/api";
import {
  cartSelection,
  cartKey,
  resolveCart,
  type CartSelection,
  type CartLine,
} from "@/lib/products/cart";

export const ghs = (n: number) =>
  `GHS ${n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
type Commerce = {
  add: (product_id: string, variant_id?: string | null, quantity?: number) => Promise<void>;
  openBag: () => void;
  openSearch: () => void;
  count: number;
  lines: CartLine[];
  ready: boolean;
};
const Context = createContext<Commerce | null>(null);
const fallback: Commerce = { add: async () => {}, openBag: () => {}, openSearch: () => {}, count: 0, lines: [], ready: false };
export function useCommerce() {
  const value = useContext(Context);
  // Pages rendered outside the storefront (admin, error screens) get an inert bag.
  return value ?? fallback;
}
export function StorefrontCommerce({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartSelection[]>([]),
    [ready, setReady] = useState(false),
    [bag, setBag] = useState(false),
    [search, setSearch] = useState(false);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const catalog = useProducts();
  useEffect(() => {
    if (ready) return;
    try {
      const stored = localStorage.getItem("voix-bag-v1");
      if (stored !== null) {
        const parsed = cartSelection.array().max(100).safeParse(JSON.parse(stored));
        if (parsed.success) setItems(parsed.data);
      } else {
        if (!catalog.isSuccess) return;
        const legacy: unknown = JSON.parse(localStorage.getItem("voix-cart") ?? "[]");
        if (Array.isArray(legacy)) {
          const migrated = legacy.slice(0, 100).flatMap((item) => {
            if (
              !item ||
              typeof item.name !== "string" ||
              !Number.isInteger(item.qty) ||
              item.qty < 1
            )
              return [];
            const product = catalog.data.find((p) => p.name === item.name && !p.has_sizes);
            return product
              ? [
                  {
                    product_id: product.id,
                    variant_id: null,
                    quantity: Math.min(item.qty, 1000000),
                  },
                ]
              : [];
          });
          setItems(migrated);
        }
      }
    } catch {
      /* Ignore malformed local bag data. */
    }
    setReady(true);
  }, [ready, catalog.data, catalog.isSuccess]);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem("voix-bag-v1", JSON.stringify(items));
      } catch {}
  }, [items, ready]);
  const lines: CartLine[] = resolveCart(catalog.data ?? [], items);
  async function add(product_id: string, variant_id: string | null = null, quantity = 1) {
    if (!ready || lock.current) throw new Error("Please wait for your bag to update.");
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
    if (next < 1) { setItems((c) => c.filter((i) => cartKey(i) !== cartKey(item))); return; }
    if (lock.current) return;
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
        lines,
        ready: ready && catalog.isSuccess,
      }}
    >
      {children}
      <Overlays
        bag={bag}
        search={search}
        closeBag={() => setBag(false)}
        closeSearch={() => setSearch(false)}
        lines={lines}
        busy={busy}
        loading={catalog.isPending}
        failed={catalog.isError}
        error={error}
        retry={() => void catalog.refetch()}
        changeQuantity={quantity}
        remove={(item) =>
          setItems((current) => current.filter((i) => cartKey(i) !== cartKey(item)))
        }
      />
    </Context.Provider>
  );
}
