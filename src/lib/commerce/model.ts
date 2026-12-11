import { z } from "zod";
import { cartSelection } from "../products/cart";
export const entrySections = [
  "reviews",
  "marketing",
  "subscribers",
  "messages",
  "discounts",
  "content",
  "blog",
  "pages",
] as const;
export const settingsSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().email().max(180),
  currency: z.literal("GHS"),
  phone: z.string().regex(/^\+?[0-9 ]{7,20}$/),
  announcement: z.string().max(180),
  shippingFee: z.number().min(0).max(10000).nullable(),
  uberPickupAddress: z.string().trim().max(250).default("Ontario Street, Madina"),
  uberPickupCity: z.string().trim().max(100).default("Accra"),
  uberPickupRegion: z.string().trim().max(100).default("Greater Accra"),
  uberPickupPhone: z.string().regex(/^\+?[0-9 ]{7,20}$/).default("+233544909011"),
  siteLive: z.boolean().default(false),
  comingSoonTitle: z.string().trim().max(120).default("Something beautiful is coming."),
  comingSoonMessage: z.string().trim().max(500).default("VOIX is preparing a new expression of scent. Join us soon."),
  comingSoonImage: z
    .string()
    .trim()
    .max(500)
    .refine((value) => value === "" || value.startsWith("/") || /^https?:\/\//.test(value), "Invalid image URL")
    .default("/voix-diffuser-living-room.png"),
  comingSoonImages: z.array(z.string().trim().max(500)).max(12).default([]),
});
export type StoreSettings = z.infer<typeof settingsSchema>;
export const defaultSettings: StoreSettings = {
  name: "VOIX",
  email: "shop@voixperfumes.com",
  currency: "GHS",
  phone: "+233544909011",
  announcement: "Handcrafted in Accra, Ghana",
  shippingFee: null,
  uberPickupAddress: "Ontario Street, Madina",
  uberPickupCity: "Accra",
  uberPickupRegion: "Greater Accra",
  uberPickupPhone: "+233544909011",
  siteLive: false,
  comingSoonTitle: "Something beautiful is coming.",
  comingSoonMessage: "VOIX is preparing a new expression of scent. Join us soon.",
  comingSoonImage: "/voix-diffuser-living-room.png",
  comingSoonImages: ["/voix-diffuser-living-room.png"],
};
export const entrySchema = z
  .object({
    id: z.string().uuid().optional(),
    section: z.enum(entrySections),
    name: z.string().trim().min(1).max(180),
    detail: z.string().max(20000),
    status: z.enum([
      "Draft",
      "Active",
      "Published",
      "Paused",
      "Approved",
      "Pending",
      "Rejected",
      "New",
      "Resolved",
      "Subscribed",
      "Unsubscribed",
    ]),
    data: z
      .object({
        slug: z
          .string()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
          .max(160)
          .optional(),
        type: z.enum(["percent", "fixed"]).optional(),
        value: z.number().min(0).max(10000).optional(),
        minimum: z.number().min(0).optional(),
        expires: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .or(z.literal(""))
          .optional(),
      })
      .default({}),
    version: z.number().int().optional(),
  })
  .superRefine((v, c) => {
    if (v.section === "discounts" && !/^[A-Za-z0-9-]{1,40}$/.test(v.name))
      c.addIssue({
        code: "custom",
        message: "Discount codes must use letters, numbers or hyphens (up to 40 characters).",
      });
    if (
      v.section === "discounts" &&
      (!v.data.type || !v.data.value || (v.data.type === "percent" && v.data.value > 100))
    )
      c.addIssue({
        code: "custom",
        message: "Enter a valid discount amount (percent must be 1–100).",
      });
    if (["blog", "pages"].includes(v.section) && !v.data.slug)
      c.addIssue({ code: "custom", message: "A URL slug is required." });
  });
export type StoreEntry = {
  id: string;
  section: string;
  name: string;
  detail: string;
  status: string;
  data: {
    slug?: string;
    type?: "percent" | "fixed";
    value?: number;
    minimum?: number;
    expires?: string;
    reviewer?: string;
    email?: string;
    rating?: number;
    product_id?: string;
  };
  version: number;
  created_at: string;
  updated_at: string;
};
export const addressSchema = z.object({
  first: z.string().trim().min(1).max(80),
  last: z.string().trim().min(1).max(80),
  country: z.string().min(1).max(80),
  address: z.string().trim().min(1).max(250),
  apartment: z.string().max(150).optional(),
  city: z.string().trim().min(1).max(100),
  region: z.string().trim().min(1).max(100),
  postal: z.string().max(30),
  phone: z.string().trim().min(5).max(30),
});
export const orderSchema = z.object({
  request_key: z.string().uuid(),
  email: z.string().trim().email().max(180),
  mode: z.enum(["ship", "pickup"]),
  delivery: z.enum(["standard", "uber"]).default("standard"),
  uber_quote_id: z.string().max(120).optional(),
  address: addressSchema,
  billing: addressSchema.optional(),
  items: z
    .array(cartSelection.extend({ quantity: z.number().int().min(1).max(100) }))
    .min(1)
    .max(50),
  note: z.string().max(2000),
  coupon: z.string().max(80),
  expected_total: z.number().nonnegative().max(10000000),
});
export type StoreOrder = {
  id: string;
  reference: string;
  customer: string;
  email: string;
  address: z.infer<typeof addressSchema>;
  mode: string;
  note: string;
  items: (import("../products/cart").OrderLine & { category: string })[];
  subtotal: number;
  discount: number;
  shipping: number | null;
  total: number;
  status: string;
  payment_status: string;
  stock_reserved: boolean;
  version: number;
  created_at: string;
  updated_at: string;
  delivery_method?: string;
  delivery_provider?: string | null;
  uber_delivery_id?: string | null;
  uber_delivery_fee?: number | null;
  uber_currency?: string | null;
  uber_tracking_url?: string | null;
  uber_status?: string | null;
  uber_estimated_delivery?: string | null;
  uber_error?: string | null;
};
export const publicFormSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("review"),
    product_id: z.string().uuid(),
    name: z.string().trim().min(1).max(100),
    email: z.string().email().max(180),
    detail: z.string().trim().min(5).max(4000),
    rating: z.number().int().min(1).max(5),
  }),
  z.object({
    kind: z.literal("subscribe"),
    email: z.string().trim().email().max(180),
    name: z.string().max(100).default(""),
  }),
  z.object({
    kind: z.literal("contact"),
    name: z.string().trim().min(1).max(100),
    email: z.string().email().max(180),
    phone: z.string().max(30),
    topic: z.string().max(100),
    detail: z.string().trim().min(3).max(4000),
  }),
]);
export function discountAmount(entry: StoreEntry | null, subtotal: number, now = new Date()) {
  if (
    !entry ||
    entry.status !== "Active" ||
    (entry.data.expires && entry.data.expires < now.toISOString().slice(0, 10)) ||
    subtotal < (entry.data.minimum ?? 0)
  )
    throw new Error("Coupon is not valid for this order.");
  return Math.min(
    subtotal,
    Math.round(
      (entry.data.type === "percent"
        ? (subtotal * (entry.data.value ?? 0)) / 100
        : (entry.data.value ?? 0)) * 100,
    ) / 100,
  );
}
export function salesMetrics(orders: StoreOrder[], range: string, now = new Date()) {
  const days =
    range === "Last 7 Days"
      ? 7
      : range === "Last 90 Days"
        ? 90
        : range === "This Year"
          ? Math.floor((now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 1)) / 86400000) + 1
          : 30;
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const selected = orders.filter((o) => new Date(o.created_at) >= start);
  const paid = selected.filter((o) => o.payment_status === "Paid" && o.status !== "Cancelled");
  const revenue = paid.reduce((a, o) => a + Number(o.total), 0);
  const sales = Array.from({ length: days }, (_, i) => {
    const d = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10);
    return {
      date: d,
      revenue: paid
        .filter((o) => o.created_at.slice(0, 10) === d)
        .reduce((a, o) => a + Number(o.total), 0),
    };
  });
  return {
    revenue,
    orders: selected.length,
    customers: new Set(selected.map((o) => o.email.toLowerCase())).size,
    average: paid.length ? revenue / paid.length : 0,
    sales,
    paid,
  };
}
