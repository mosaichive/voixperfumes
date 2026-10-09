import { describe, expect, it } from "vitest";
import {
  MAX_IMAGE_BYTES,
  productInput,
  productSlug,
  validateProductImage,
  visibleProducts,
  type LiveProduct,
} from "./model";
const input = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "VOIX",
  slug: "voix",
  category: "Men" as const,
  tags: ["Men", "Limited Editions"],
  price: 500,
  max_price: null,
  stock: 4,
  active: true,
  primary_image_url: "https://example.com/primary.jpg",
  hover_image_url: null,
  badge: "",
  rating: 5,
  reviews: 2,
  sort_order: 1,
  created_at: "",
  updated_at: "",
  archived_at: null,
};
const product: LiveProduct = {
  ...productInput.parse(input),
  created_at: "",
  updated_at: "",
  archived_at: null,
};
describe("live product validation", () => {
  it("preserves multi-category placement and excludes inactive and archived records", () => {
    expect(visibleProducts([product], "Limited Editions")).toEqual([product]);
    expect(visibleProducts([product], "Women")).toEqual([]);
    expect(
      visibleProducts([
        { ...product, active: false },
        { ...product, archived_at: "2026-10-08" },
      ]),
    ).toEqual([]);
  });
  it("keeps sold-out records visible for the storefront sold-out state", () => {
    expect(visibleProducts([{ ...product, stock: 0 }])).toHaveLength(1);
  });
  it("validates inventory, ranges, and category membership", () => {
    expect(productInput.safeParse(product).success).toBe(true);
    for (const patch of [{ stock: -1 }, { stock: 1.5 }, { max_price: 499 }, { tags: ["Women"] }]) {
      expect(productInput.safeParse({ ...product, ...patch }).success).toBe(false);
    }
  });
  it("rejects empty, oversized, and unsupported uploads", () => {
    expect(validateProductImage({ type: "image/jpeg", size: MAX_IMAGE_BYTES })).toBeNull();
    expect(validateProductImage({ type: "image/svg+xml", size: 100 })).toBeTruthy();
    expect(validateProductImage({ type: "image/png", size: MAX_IMAGE_BYTES + 1 })).toBeTruthy();
    expect(validateProductImage({ type: "image/webp", size: 0 })).toBeTruthy();
  });
  it("creates safe readable slugs", () =>
    expect(productSlug("Déjà Vu / Special")).toBe("deja-vu-special"));
});
