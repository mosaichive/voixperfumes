import { describe, it, expect } from "vitest";
import { productInput, productPricing, purchaseOption, type LiveProduct } from "./model";
import { resolveCart, orderLineSnapshots } from "./cart";
const id = "00000000-0000-4000-8000-000000000001";
const product: LiveProduct = {
  ...productInput.parse({
    id,
    name: "Test fragrance",
    slug: "test-fragrance",
    category: "Women",
    tags: ["Women"],
    price: 100,
    max_price: null,
    stock: 5,
    active: true,
    primary_image_url: "https://example.com/a.jpg",
    hover_image_url: null,
    badge: "",
    rating: 0,
    reviews: 0,
    sort_order: 0,
  }),
  created_at: "",
  updated_at: "",
  archived_at: null,
};
const variants = [
  {
    id: "00000000-0000-4000-8000-000000000002",
    size_label: "30ml",
    price: 650,
    stock: 12,
    sku: "30",
    active: true,
    sort_order: 0,
    badge: "",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    size_label: "50ml",
    price: 800,
    stock: 0,
    sku: "50",
    active: true,
    sort_order: 1,
    badge: "",
  },
];
describe("live product purchase rules", () => {
  it("uses base inventory only without sizes", () => {
    expect(purchaseOption(product)?.stock).toBe(5);
    expect(purchaseOption(product, variants[0]!.id)).toBeNull();
    expect(
      resolveCart([product], [{ product_id: id, variant_id: null, quantity: 6 }])[0]?.available,
    ).toBe(false);
  });
  it("derives price range and inventory from active variants", () => {
    expect(productPricing({ ...product, has_sizes: true, variants })).toEqual({
      price: 650,
      max_price: 800,
      stock: 12,
    });
    expect(
      productPricing({
        ...product,
        has_sizes: true,
        variants: variants.map((v) => ({ ...v, active: false })),
      }),
    ).toEqual({ price: 0, max_price: null, stock: 0 });
  });
  it("requires a size and prevents buying a sold-out or inactive size", () => {
    const p = { ...product, has_sizes: true, variants };
    expect(purchaseOption(p)).toBeNull();
    expect(purchaseOption(p, variants[1]!.id)?.stock).toBe(0);
    expect(
      resolveCart([p], [{ product_id: id, variant_id: variants[1]!.id, quantity: 1 }])[0]
        ?.available,
    ).toBe(false);
    expect(purchaseOption({ ...p, active: false }, variants[0]!.id)).toBeNull();
  });
  it("captures fulfillment details independently of later catalog changes", () => {
    const lines = resolveCart(
      [{ ...product, has_sizes: true, variants }],
      [{ product_id: id, variant_id: variants[0]!.id, quantity: 2 }],
    );
    const snapshot = orderLineSnapshots(lines)[0]!;
    expect(snapshot).toMatchObject({
      product_id: id,
      variant_id: variants[0]!.id,
      size_label: "30ml",
      quantity: 2,
      unit_price: 650,
      sku: "30",
      name: product.name,
    });
    expect(() => orderLineSnapshots([{ ...lines[0]!, available: false }])).toThrow("unavailable");
  });
  it("validates active sizes and unique gallery roles", () => {
    expect(productInput.safeParse({ ...product, has_sizes: true }).success).toBe(false);
    expect(
      productInput.safeParse({
        ...product,
        has_sizes: true,
        variants: [variants[0], { ...variants[1], size_label: "30ML" }],
      }).success,
    ).toBe(false);
    const image = {
      id,
      image_url: product.primary_image_url,
      sort_order: 0,
      is_primary: true,
      is_hover: false,
      alt_text: "",
    };
    expect(
      productInput.safeParse({ ...product, images: [image, { ...image, id: variants[0]!.id }] })
        .success,
    ).toBe(false);
  });
});
