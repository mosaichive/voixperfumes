import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useProducts } from "@/lib/products/queries";
import { getStoreAdmin } from "@/lib/commerce/api";
import type { StoreOrder, StoreEntry, StoreSettings } from "@/lib/commerce/model";
import type { Product } from "./data";
type Customer = {
  id: string;
  name: string;
  email: string;
  orders: number;
  spent: number;
  date: string;
  status: string;
};
type Data = {
  products: Product[];
  orders: (StoreOrder & { date: string; image: string })[];
  customers: Customer[];
  entries: Record<string, StoreEntry[]>;
  activity: string[];
  settings: StoreSettings;
  settingsVersion: number;
  visits: { day: string; country: string; visits: number }[];
};
const Context = createContext<{ data: Data; refresh: () => Promise<void> } | null>(null);
export function AdminState({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [loadingTimedOut, setLoadingTimedOut] = useState(false);
  const catalog = useProducts(true);
  const query = useQuery({
    queryKey: ["store-admin"],
    queryFn: () => getStoreAdmin(),
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });
  useEffect(() => {
    if (!query.isPending) {
      setLoadingTimedOut(false);
      return;
    }
    const timer = window.setTimeout(() => setLoadingTimedOut(true), 10000);
    return () => window.clearTimeout(timer);
  }, [query.isPending]);
  if (query.isPending)
    return (
      <div className="voix-admin admin-empty" role="status">
        {loadingTimedOut ? "Store data is taking longer than expected…" : "Loading live store data…"}
        {loadingTimedOut && <button onClick={() => void query.refetch()}>Try again</button>}
      </div>
    );
  if (query.isError)
    return (
      <div className="voix-admin admin-empty" role="alert">
        <h2>Store data could not be loaded.</h2>
        <p>{query.error.message}</p>
        <button onClick={() => void query.refetch()}>Try again</button>
      </div>
    );
  const result = query.data;
  const paid = result.orders.filter((o) => o.payment_status === "Paid" && o.status !== "Cancelled");
  const products = (catalog.data ?? []).map((p) => {
    const lines = paid.flatMap((o) => o.items).filter((i) => i.product_id === p.id);
    return {
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.price,
      stock: p.stock,
      active: p.active,
      image: p.primary_image_url,
      sales: lines.reduce((s, i) => s + i.quantity, 0),
      revenue: lines.reduce((s, i) => s + i.quantity * i.unit_price, 0),
    };
  });
  const customers = new Map<string, Customer>();
  for (const o of result.orders) {
    const c = customers.get(o.email) ?? {
      id: o.email,
      name: o.customer,
      email: o.email,
      orders: 0,
      spent: 0,
      date: o.created_at.slice(0, 10),
      status: "Active",
    };
    c.orders++;
    if (o.payment_status === "Paid" && o.status !== "Cancelled") c.spent += Number(o.total);
    if (o.created_at.slice(0, 10) < c.date) c.date = o.created_at.slice(0, 10);
    customers.set(o.email, c);
  }
  const entries: Record<string, StoreEntry[]> = {};
  for (const e of result.entries) (entries[e.section] ??= []).push(e);
  const data: Data = {
    products,
    orders: result.orders.map((o) => ({
      ...o,
      date: o.created_at.slice(0, 10),
      image: o.items[0]?.primary_image ?? "",
    })),
    customers: [...customers.values()],
    entries,
    activity: result.activity.map(
      (a) => `${new Date(a.created_at).toLocaleString("en-GB")} · ${a.event}`,
    ),
    settings: result.settings,
    settingsVersion: result.settingsVersion,
    visits: result.visits,
  };
  return (
    <Context.Provider
      value={{
        data,
        refresh: async () => {
          await Promise.all([
            client.invalidateQueries({ queryKey: ["store-admin"] }),
            client.invalidateQueries({ queryKey: ["store-public"] }),
            client.invalidateQueries({ queryKey: ["live-products"] }),
          ]);
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useAdminData() {
  const value = useContext(Context);
  if (!value) throw new Error("Admin data missing");
  return value;
}
