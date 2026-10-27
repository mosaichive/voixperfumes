import { describe, it, expect } from "vitest";
import {
  productInput,
  productVariant,
  productPricing,
  matchesProductSearch,
  categoryPath,
  type LiveProduct,
} from "./model";
import { resolveCart, orderLineSnapshots } from "./cart";
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const base = productInput.parse({
  id: uuid(1),
  name: "Amber Room Diffuser",
  slug: "amber-room-diffuser",
  product_type: "room_diffuser",
  category: "Reed Diffusers",
  subcategory: "Reed Diffuser",
  collection: "Home Edit",
  tags: ["Reed Diffusers"],
  price: 100,
  max_price: null,
  stock: 5,
  active: true,
  primary_image_url: "https://example.com/a.jpg",
  hover_image_url: null,
  badge: "NEW",
  rating: 0,
  reviews: 0,
  sort_order: 0,
});
const live = (patch: object = {}): LiveProduct => ({
  ...base,
  created_at: "2026-10-24",
  updated_at: "2026-10-24",
  archived_at: null,
  ...patch,
});
const variant = (n: number, shade_name: string, size_label = "", stock = 10) =>
  productVariant.parse({
    id: uuid(n),
    shade_name,
    shade_hex: "#8B2635",
    size_label,
    price: 100 + n,
    stock,
    sku: `SKU-${n}`,
    active: true,
    sort_order: n,
    badge: "",
  });
describe("room diffusers shared catalog", () => {
  it("supports no variants without requiring diffuser attributes", () => {
    expect(productInput.safeParse(base).success).toBe(true);
    expect(
      resolveCart([live()], [{ product_id: base.id, variant_id: null, quantity: 1 }])[0],
    ).toMatchObject({ available: true, shade_name: "", size_label: "", unit_price: 100 });
  });
  it.each([
    [[variant(2, "Ruby Red"), variant(3, "Rose Nude")]],
    [[variant(2, "", "30ml"), variant(3, "", "50ml")]],
    [[variant(2, "Deep 07", "30ml"), variant(3, "Deep 07", "50ml")]],
  ])("accepts shade, size and combination models", (variants) => {
    expect(productInput.safeParse({ ...base, has_sizes: true, variants }).success).toBe(true);
  });
  it("rejects duplicate combinations, partial dimensions and foreign images", () => {
    const v = variant(2, "Ruby");
    expect(
      productInput.safeParse({ ...base, has_sizes: true, variants: [v, { ...v, id: uuid(3) }] })
        .success,
    ).toBe(false);
    expect(
      productInput.safeParse({ ...base, has_sizes: true, variants: [v, variant(3, "", "50ml")] })
        .success,
    ).toBe(false);
    expect(
      productInput.safeParse({ ...base, has_sizes: true, variants: [{ ...v, image_id: uuid(99) }] })
        .success,
    ).toBe(false);
  });
  it("uses stock from each shade and preserves exact variant details in mixed cart", () => {
    const v = variant(2, "Ruby Red", "4g"),
      empty = variant(3, "Mocha", "4g", 0);
    const p = live({
      has_sizes: true,
      variants: [v, empty],
      images: [
        {
          id: uuid(8),
          image_url: "https://example.com/ruby.jpg",
          is_primary: true,
          is_hover: false,
          sort_order: 0,
          alt_text: "Ruby",
        },
      ],
    });
    p.variants[0]!.image_id = uuid(8);
    const fragrance = live({
      id: uuid(9),
      product_type: "fragrance",
      category: "Women",
      tags: ["Women"],
      name: "Fragrance",
    });
    const lines = resolveCart(
      [p, fragrance],
      [
        { product_id: p.id, variant_id: v.id, quantity: 2 },
        { product_id: fragrance.id, variant_id: null, quantity: 1 },
      ],
    );
    expect(orderLineSnapshots(lines)[0]).toMatchObject({
      shade_name: "Ruby Red",
      size_label: "4g",
      sku: "SKU-2",
      unit_price: 102,
      primary_image: "https://example.com/ruby.jpg",
    });
    expect(productPricing(p).stock).toBe(10);
    expect(
      resolveCart([p], [{ product_id: p.id, variant_id: empty.id, quantity: 1 }])[0]?.available,
    ).toBe(false);
    expect(
      resolveCart(
        [{ ...p, active: false }],
        [{ product_id: p.id, variant_id: v.id, quantity: 1 }],
      )[0]?.available,
    ).toBe(false);
  });
  it("searches shade, category, collection and subcategory across words", () => {
    const p = live({ variants: [variant(2, "Ruby Red")] });
    for (const q of ["amber diffuser", "home edit", "reed"])
      expect(matchesProductSearch(p, q)).toBe(true);
    expect(categoryPath("Reed Diffusers")).toBe("/room-diffusers/reed-diffusers");
    expect(categoryPath("Women")).toBe("/women");
  });
});
