import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useProducts } from "@/lib/products/queries";
import { initialActivity, seedOrders, seedProducts, type Order, type Product } from "./data";
type Entry = { id: string; name: string; status: string; detail: string };
type Data = { products: Product[]; orders: Order[]; entries: Record<string, Entry[]>; activity: string[]; settings: { name: string; email: string; currency: string } };
const initial: Data = { products: seedProducts, orders: seedOrders, activity: initialActivity, settings: { name: "VOIX", email: "shop@voixperfumes.com", currency: "GHS" }, entries: {} };
const key = "voix-admin-workspace-v2";
const Context = createContext<{ data: Data; update: (fn: (state: Data) => Data) => void; log: (text: string) => void; reset: () => void } | null>(null);
export function AdminState({ children }: { children: ReactNode }) {
  const catalog = useProducts(true);
  const [data, setData] = useState<Data>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try { localStorage.removeItem("voix-admin-demo-v1"); const saved = JSON.parse(localStorage.getItem(key) ?? "null"); if (saved && Array.isArray(saved.products) && Array.isArray(saved.orders) && saved.entries && saved.settings && Array.isArray(saved.activity)) setData({ ...saved, products: seedProducts }); } catch { /* A corrupt demo cache falls back to the sample dataset. */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) { try { localStorage.setItem(key, JSON.stringify({ ...data, products: [] })); } catch { /* Editing remains available when storage is disabled. */ } } }, [data, loaded]);
  return <Context.Provider value={{ data: { ...data, products: (catalog.data ?? []).map(p => ({ id: p.id, name: p.name, category: p.category, price: p.price, stock: p.stock, active: p.active, image: p.primary_image_url, sales: 0, revenue: 0 })) }, update: setData, log: text => setData(state => ({ ...state, activity: [text, ...state.activity].slice(0, 40) })), reset: () => setData(initial) }}>{children}</Context.Provider>;
}
export function useAdminData() { const value = useContext(Context); if (!value) throw new Error("Admin state missing"); return value; }
