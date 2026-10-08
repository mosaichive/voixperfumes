import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useProducts } from "@/lib/products/queries";
import { initialActivity, seedOrders, seedProducts, type Order, type Product } from "./data";
type Entry = { id: string; name: string; status: string; detail: string };
type Data = { products: Product[]; orders: Order[]; entries: Record<string, Entry[]>; activity: string[]; settings: { name: string; email: string; currency: string } };
const initial: Data = { products: seedProducts, orders: seedOrders, activity: initialActivity, settings: { name: "VOIX", email: "shop@voixperfumes.com", currency: "GHS" }, entries: {
  reviews: seedProducts.map((p, i) => ({ id: `R${i}`, name: p.name, detail: ["Beautiful fragrance and presentation.", "A new favourite.", "Rich and long lasting.", "A thoughtful gift.", "Love the dry-down."][i]!, status: i === 3 ? "Pending" : "Approved" })),
  marketing: [{ id: "M1", name: "New Arrivals Launch", detail: "Email campaign · 42.5% open rate", status: "Draft" }, { id: "M2", name: "Summer Collection", detail: "Social campaign", status: "Draft" }],
  discounts: [{ id: "D1", name: "WELCOME10", detail: "10% off · first order", status: "Active" }],
  blog: [{ id: "B1", name: "The art of finding your signature scent", detail: "Journal · Fragrance", status: "Draft" }],
  pages: [{ id: "PG1", name: "Our story", detail: "Brand page", status: "Draft" }, { id: "PG2", name: "Contact", detail: "/contact", status: "Published" }],
  content: [{ id: "CT1", name: "Spring collection imagery", detail: "Asset collection · 5 images", status: "Draft" }],
} };
const key = "voix-admin-demo-v1";
const Context = createContext<{ data: Data; update: (fn: (state: Data) => Data) => void; log: (text: string) => void; reset: () => void } | null>(null);
export function AdminState({ children }: { children: ReactNode }) {
  const catalog = useProducts(true);
  const [data, setData] = useState<Data>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem(key) ?? "null"); if (saved && Array.isArray(saved.products) && Array.isArray(saved.orders) && saved.entries && saved.settings && Array.isArray(saved.activity)) setData({ ...saved, products: seedProducts }); } catch { /* A corrupt demo cache falls back to the sample dataset. */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) { try { localStorage.setItem(key, JSON.stringify({ ...data, products: [] })); } catch { /* Editing remains available when storage is disabled. */ } } }, [data, loaded]);
  return <Context.Provider value={{ data: { ...data, products: (catalog.data ?? []).map(p => ({ id: p.id, name: p.name, category: p.category, price: p.price, stock: p.stock, active: p.active, image: p.primary_image_url, sales: seedProducts.find(s => s.name === p.name)?.sales ?? 0, revenue: seedProducts.find(s => s.name === p.name)?.revenue ?? 0 })) }, update: setData, log: text => setData(state => ({ ...state, activity: [text, ...state.activity].slice(0, 40) })), reset: () => setData(initial) }}>{children}</Context.Provider>;
}
export function useAdminData() { const value = useContext(Context); if (!value) throw new Error("Admin state missing"); return value; }
