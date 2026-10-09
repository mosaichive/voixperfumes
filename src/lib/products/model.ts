import { z } from "zod";

export const productCategories = [
  "Men",
  "Women",
  "Unisex",
  "Limited Editions",
  "Collections",
  "Body Care",
] as const;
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
  size_label: z.string().trim().min(1).max(60),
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
        message: "Add at least one active size option.",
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
      new Set(product.variants.filter((v) => v.active).map((v) => v.size_label.toLowerCase()))
        .size !== product.variants.filter((v) => v.active).length
    )
      context.addIssue({
        code: "custom",
        path: ["variants"],
        message: "Size labels must be unique.",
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
      : { price: p.price, stock: p.stock, sku: p.sku, size_label: "", id: null };
  return p.variants.find((v) => v.id === variantId && v.active) ?? null;
}
export const categoryPath = (category: string) => "/" + category.toLowerCase().replaceAll(" ", "-");
export const productPath = (slug: string) => `/products/${slug}`;
