import { z } from "zod";
import { purchaseOption, type LiveProduct } from "./model";
export const cartSelection = z.object({
  product_id: z.string().uuid(),
  variant_id: z.string().uuid().nullable(),
  quantity: z.number().int().min(1).max(1000000),
});
export type CartSelection = z.infer<typeof cartSelection>;
export type CartLine = CartSelection & {
  name: string;
  slug: string;
  size_label: string;
  shade_name: string;
  unit_price: number;
  primary_image: string;
  stock: number;
  sku: string;
  available: boolean;
};
export function resolveCart(products: LiveProduct[], items: CartSelection[]): CartLine[] {
  return items.map((item) => {
    const product = products.find((p) => p.id === item.product_id);
    const option = product ? purchaseOption(product, item.variant_id) : null;
    return {
      ...item,
      name: product?.name ?? "Unavailable product",
      slug: product?.slug ?? "",
      size_label: option?.size_label ?? "",
      shade_name: option?.shade_name ?? "",
      unit_price: option?.price ?? 0,
      primary_image:
        product?.images.find((i) => i.id === option?.image_id)?.image_url ??
        product?.primary_image_url ??
        "",
      sku: option?.sku ?? "",
      stock: option?.stock ?? 0,
      available: !!option && option.stock >= item.quantity,
    };
  });
}
export const cartKey = (item: Pick<CartSelection, "product_id" | "variant_id">) =>
  `${item.product_id}:${item.variant_id ?? "base"}`;

// Persist this snapshot at order creation so fulfillment survives catalog edits.
export type OrderLine = Omit<CartLine, "available" | "stock" | "slug">;
export function orderLineSnapshots(lines: CartLine[]): OrderLine[] {
  if (lines.some((line) => !line.available))
    throw new Error("An order contains unavailable items.");
  return lines.map(({ available, stock, slug, ...snapshot }) => snapshot);
}
