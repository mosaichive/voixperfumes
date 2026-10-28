import { z } from "zod";

export const fragranceCategories = [
  "Men",
  "Women",
  "Unisex",
  "Limited Editions",
  "Collections",
  "Body Care",
] as const;
export const diffuserCategories = ["Reed Diffusers", "Refills", "Diffuser Sets"] as const;
export const productCategories = [...fragranceCategories, ...diffuserCategories] as const;
export const productTypes = ["fragrance", "room_diffuser", "body_care", "diffuser_set"] as const;
export const productTypeLabels = {
  fragrance: "Fragrance",
  room_diffuser: "Room Diffuser",
  body_care: "Body Care",
  diffuser_set: "Diffuser Set",
};
export const diffuserSubcategories: Record<string, string[]> = {
  "Reed Diffusers": ["Reed Diffuser", "Mini Diffuser", "Large Diffuser"],
  Refills: ["Diffuser Refill", "Replacement Reeds"],
  "Diffuser Sets": ["Gift Set", "Discovery Set"],
};
export const diffuserFields = {
  scent_family: "Scent family",
  scent_notes: "Scent notes",
  room: "Suggested room",
  diffusion_duration: "Diffusion duration",
  materials: "Materials",
  how_to_use: "How to use",
  safety: "Safety & care",
  volume_or_weight: "Volume",
} as const;
// Retain the existing database JSON column to preserve saved catalog data.
export const cosmeticDetails = z.object(
  Object.fromEntries(
    Object.keys(diffuserFields).map((k) => [k, z.string().trim().max(10000).optional()]),
  ) as Record<keyof typeof diffuserFields, z.ZodOptional<z.ZodString>>,
);
export const productCategory = z.enum(productCategories);
export const productImage = z.object({
  id: z.string().uuid(),
  image_url: z.string().url(),
  sort_order: z.number().int(),
  is_primary: z.boolean(),
  is_hover: z.boolean(),
  alt_text: z.string().max(250),
});
export const productVariant = z.object({
  id: z.string().uuid(),
  size_label: z.string().trim().max(60),
  shade_name: z.string().trim().max(80).optional(),
  shade_hex: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .or(z.literal(""))
    .optional(),
  shade_family: z.string().max(80).optional(),
  undertone: z.string().max(80).optional(),
  image_id: z.string().uuid().nullable().optional(),
  price: z.number().finite().min(0).max(10000000),
  stock: z.number().int().min(0).max(1000000),
  sku: z.string().max(100),
  active: z.boolean(),
  sort_order: z.number().int(),
  badge: z.string().max(100),
});
export type ProductImage = z.infer<typeof productImage>;
export type ProductVariant = z.infer<typeof productVariant>;
export const productInput = z
  .object({
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(160),
    slug: z
      .string()
      .min(1)
      .max(180)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    category: productCategory,
    product_type: z.enum(productTypes).default("fragrance"),
    subcategory: z.string().trim().max(100).default(""),
    collection: z.string().trim().max(160).default(""),
    brand: z.string().max(80).default("VOIX"),
    featured: z.boolean().default(false),
    new_arrival: z.boolean().default(false),
    cosmetic_details: cosmeticDetails.default({}),
    tags: z.array(z.enum([...productCategories, "New"])).max(7),
    price: z.number().finite().min(0).max(10000000),
    max_price: z.number().finite().min(0).max(10000000).nullable(),
    stock: z.number().int().min(0).max(1000000),
    active: z.boolean(),
    primary_image_url: z.string().url(),
    hover_image_url: z.string().url().nullable(),
    badge: z.string().max(100),
    rating: z.number().min(0).max(5),
    reviews: z.number().int().min(0),
    sort_order: z.number().int(),
    fragrance_type: z.string().max(120).default(""),
    short_tagline: z.string().max(500).default(""),
    description: z.string().max(20000).default(""),
    sku: z.string().max(100).default(""),
    care_instructions: z.string().max(10000).default(""),
    has_sizes: z.boolean().default(false),
    show_notes: z.boolean().default(false),
    top_notes: z.string().max(1000).default(""),
    heart_notes: z.string().max(1000).default(""),
    base_notes: z.string().max(1000).default(""),
    images: z.array(productImage).max(50).default([]),
    variants: z.array(productVariant).max(50).default([]),
  })
  .superRefine((product, context) => {
    const diffuser = isDiffuser(product);
    if (diffuser !== (diffuserCategories as readonly string[]).includes(product.category))
      context.addIssue({ code: "custom", message: "Choose a category matching the product type." });
    if (product.has_sizes) {
      const active = product.variants.filter((v) => v.active);
      const shaded = active.some((v) => v.shade_name);
      const sized = active.some((v) => v.size_label);
      for (const v of active) {
        if (
          (!v.size_label && !v.shade_name) ||
          (shaded && !v.shade_name) ||
          (sized && !v.size_label) ||
          (!diffuser && v.shade_name)
        )
          context.addIssue({
            code: "custom",
            message:
              "Each active option must have the same shade/size dimensions; fragrance uses sizes only.",
          });
        if (v.image_id && !product.images.some((i) => i.id === v.image_id))
          context.addIssue({
            code: "custom",
            message: "Variant image must belong to this gallery.",
          });
      }
    }
    if (
      product.images.length &&
      (product.images.filter((i) => i.is_primary).length !== 1 ||
        product.images.filter((i) => i.is_hover).length > 1)
    )
      context.addIssue({
        code: "custom",
        path: ["images"],
        message: "Choose exactly one primary image and at most one hover image.",
      });
    if (product.has_sizes && !product.variants.some((v) => v.active))
      context.addIssue({
        code: "custom",
        path: ["variants"],
        message: "Add at least one active variant.",
      });
    if (
      new Set(product.images.map((i) => i.id)).size !== product.images.length ||
      new Set(product.variants.map((v) => v.id)).size !== product.variants.length
    )
      context.addIssue({
        code: "custom",
        message: "Duplicate media or variant IDs are not allowed.",
      });
    if (
      product.has_sizes &&
      new Set(
        product.variants
          .filter((v) => v.active)
          .map((v) => (v.shade_name ?? "").toLowerCase() + "|" + v.size_label.toLowerCase()),
      ).size !== product.variants.filter((v) => v.active).length
    )
      context.addIssue({
        code: "custom",
        path: ["variants"],
        message: "Shade and size combinations must be unique.",
      });
    if (product.max_price !== null && product.max_price < product.price) {
      context.addIssue({
        code: "custom",
        path: ["max_price"],
        message: "Maximum price must be at least the base price.",
      });
    }
    if (!product.tags.includes(product.category)) {
      context.addIssue({
        code: "custom",
        path: ["tags"],
        message: "Product tags must include its category.",
      });
    }
  });
export type ProductInput = z.infer<typeof productInput>;
export type LiveProduct = ProductInput & {
  sold_units?: number;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const imageTypes = ["image/jpeg", "image/png", "image/webp"] as const;
export function validateProductImage(file: { size: number; type: string }) {
  if (!(imageTypes as readonly string[]).includes(file.type))
    return "Choose a JPG, PNG, or WEBP image.";
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) return "Choose an image up to 5 MB.";
  return null;
}
export function productSlug(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
export function visibleProducts(products: LiveProduct[], category?: string) {
  return products.filter(
    (product) =>
      product.active &&
      !product.archived_at &&
      (!category || product.tags.includes(category as LiveProduct["tags"][number])),
  );
}

export function productPricing(
  p: Pick<ProductInput, "has_sizes" | "variants" | "price" | "max_price" | "stock">,
) {
  if (!p.has_sizes) return { price: p.price, max_price: p.max_price, stock: p.stock };
  const variants = p.variants.filter((v) => v.active);
  const prices = variants.map((v) => v.price);
  const price = prices.length ? Math.min(...prices) : 0;
  const max = prices.length ? Math.max(...prices) : 0;
  return {
    price,
    max_price: max > price ? max : null,
    stock: variants.reduce((n, v) => n + v.stock, 0),
  };
}
export function purchaseOption(p: LiveProduct, variantId?: string | null) {
  if (!p.active || p.archived_at) return null;
  if (!p.has_sizes)
    return variantId
      ? null
      : {
          price: p.price,
          stock: p.stock,
          sku: p.sku,
          size_label: "",
          shade_name: "",
          image_id: null,
          id: null,
        };
  return p.variants.find((v) => v.id === variantId && v.active) ?? null;
}
export const categoryPath = (category: string) =>
  ((diffuserCategories as readonly string[]).includes(category) ? "/room-diffusers/" : "/") +
  category.toLowerCase().replaceAll(" ", "-");
export function isDiffuser(p: { product_type?: string }) {
  return p.product_type === "room_diffuser" || p.product_type === "diffuser_set";
}
export function productSearchText(p: LiveProduct) {
  return [
    p.name,
    p.category,
    p.subcategory,
    p.collection,
    p.description,
    p.fragrance_type,
    ...Object.values(p.cosmetic_details ?? {}),
    p.badge,
    ...p.variants
      .filter((v) => v.active)
      .flatMap((v) => [v.shade_name, v.shade_family, v.size_label]),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}
export function matchesProductSearch(p: LiveProduct, q: string) {
  const text = productSearchText(p);
  return q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}
export const productPath = (slug: string) => `/products/${slug}`;

export function homepageBestsellers(products: LiveProduct[]) {
  return visibleProducts(products).filter(product => product.featured)
    .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
}
