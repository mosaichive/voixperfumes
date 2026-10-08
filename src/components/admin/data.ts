import black from "@/assets/m-black.jpg";
import apex from "@/assets/m-apex.jpg";
import beast from "@/assets/m-beast.jpg";
import deeper from "@/assets/p1.jpg";
import voyager from "@/assets/m-voyager.jpg";
export const money = (value: number) => `₵${value.toLocaleString("en-GH", { maximumFractionDigits: 0 })}`;
export const categories = ["Men", "Women", "Unisex", "Limited Editions", "Collections", "Body Care"];
export type Product = { id: string; name: string; category: string; price: number; stock: number; active: boolean; image: string; sales: number; revenue: number };
export type Order = { id: string; customer: string; email: string; total: number; status: string; date: string; image: string };
export const seedProducts: Product[] = [
  { id: "P001", name: "Black Excellence", category: "Limited Editions", price: 6550, stock: 24, active: true, image: black, sales: 124, revenue: 98250 },
  { id: "P002", name: "The Apex", category: "Men", price: 2900, stock: 18, active: true, image: apex, sales: 98, revenue: 65100 },
  { id: "P003", name: "The Beast", category: "Limited Editions", price: 3000, stock: 12, active: true, image: beast, sales: 87, revenue: 54000 },
  { id: "P004", name: "Deeper Than Words", category: "Men", price: 550, stock: 9, active: true, image: deeper, sales: 64, revenue: 38550 },
  { id: "P005", name: "The Voyager", category: "Limited Editions", price: 2050, stock: 6, active: true, image: voyager, sales: 52, revenue: 32400 },
];
export const seedOrders: Order[] = [
  { id: "VX1192", customer: "Ama Serwaa", email: "ama@example.com", total: 3000, status: "Processing", date: "2026-04-30", image: beast },
  { id: "VX1191", customer: "Kwame Mensah", email: "kwame@example.com", total: 1550, status: "Completed", date: "2026-04-30", image: deeper },
  { id: "VX1190", customer: "Nana Adjei", email: "nana@example.com", total: 2900, status: "Shipped", date: "2026-04-29", image: apex },
  { id: "VX1189", customer: "Efua Ofori", email: "efua@example.com", total: 6550, status: "Processing", date: "2026-04-29", image: black },
  { id: "VX1188", customer: "Yaw Boateng", email: "yaw@example.com", total: 1300, status: "Completed", date: "2026-04-28", image: voyager },
  { id: "VX1187", customer: "Akosua Owusu", email: "akosua@example.com", total: 2050, status: "Cancelled", date: "2026-04-27", image: voyager },
];
export const seedCustomers = seedOrders.map((o, i) => ({ id: `C00${i + 1}`, name: o.customer, email: o.email, orders: i + 2, spent: o.total, date: o.date, status: "Active" }));
export const categorySales = categories.map((name, i) => ({ name, value: [32, 28, 18, 12, 7, 3][i], color: ["#806037", "#a97a36", "#c79c59", "#dab575", "#e9cfa2", "#f1e4ce"][i] }));
export const initialActivity = ["New order #VX1192", "Product review received", "New customer registered", "Product updated: The Beast", "Inventory low: Parfum Shea Butter"];
export const sections = ["dashboard", "orders", "products", "collections", "customers", "reviews", "marketing", "discounts", "analytics", "content", "blog", "pages", "settings", "team-access", "system-logs"] as const;
export type Section = typeof sections[number];
export const labels = ["Dashboard", "Orders", "Products", "Collections", "Customers", "Reviews", "Marketing", "Discounts", "Analytics", "Content", "Blog", "Pages", "Settings", "Team & Access", "System Logs"];
