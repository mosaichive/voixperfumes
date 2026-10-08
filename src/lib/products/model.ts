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
  })
  .superRefine((product, context) => {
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
