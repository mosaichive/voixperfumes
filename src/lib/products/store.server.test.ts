import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  write: vi.fn(),
  current: vi.fn(),
  client: vi.fn(),
  header: vi.fn(),
  rpc: vi.fn(),
}));
vi.mock("../admin/auth.server", () => ({
  requireAdminWrite: mocks.write,
  currentAdmin: mocks.current,
}));
vi.mock("@tanstack/react-start/server", () => ({ setResponseHeader: mocks.header }));
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.client }));
import {
  changeProduct,
  cleanupImages,
  imageSignature,
  listProducts,
  prepareImage,
  saveProduct,
} from "./store.server";
import { productInput, type ProductInput } from "./model";
const id = "00000000-0000-4000-8000-000000000001";
const base = "https://example.supabase.co/storage/v1/object/public/product-images/";
const primary = `${id}/primary-${id}.jpg`;
const hover = `${id}/hover-${id}.png`;
const product: ProductInput = productInput.parse({
  id,
  name: "Test",
  slug: "test",
  category: "Men",
  tags: ["Men"],
  price: 10,
  max_price: null,
  stock: 1,
  active: true,
  primary_image_url: base + primary,
  hover_image_url: base + hover,
  badge: "",
  rating: 0,
  reviews: 0,
  sort_order: 1,
  images: [
    {
      id,
      image_url: base + primary,
      sort_order: 0,
      is_primary: true,
      is_hover: false,
      alt_text: "",
    },
    {
      id: "00000000-0000-4000-8000-000000000002",
      image_url: base + hover,
      sort_order: 1,
      is_primary: false,
      is_hover: true,
      alt_text: "",
    },
  ],
});
let chain: Record<string, ReturnType<typeof vi.fn>>;
let storage: {
  createSignedUploadUrl: ReturnType<typeof vi.fn>;
  getPublicUrl: ReturnType<typeof vi.fn>;
  download: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.write.mockResolvedValue(undefined);
  mocks.current.mockResolvedValue({ user: { role: "Super Admin" } });
  process.env["SUPABASE_URL"] = "https://example.supabase.co";
  process.env["SUPABASE_SECRET_KEY"] = "test-secret";
  process.env["SUPABASE_PUBLISHABLE_KEY"] = "test-public";
  chain = Object.fromEntries(
    ["select", "eq", "is", "order", "or", "limit", "update", "insert"].map((n) => [
      n,
      vi.fn().mockImplementation(() => chain),
    ]),
  );
  chain["maybeSingle"] = vi.fn().mockResolvedValue({ data: null, error: null });
  chain["single"] = vi.fn().mockResolvedValue({ data: product, error: null });
  storage = {
    createSignedUploadUrl: vi
      .fn()
      .mockResolvedValue({ data: { signedUrl: "https://example.supabase.co/signed" } }),
    getPublicUrl: vi.fn((path) => ({ data: { publicUrl: base + path } })),
    download: vi.fn((path) =>
      Promise.resolve({
        data: {
          size: 100,
          type: path.endsWith("png") ? "image/png" : "image/jpeg",
          slice: () => ({
            arrayBuffer: async () =>
              new Uint8Array(
                path.endsWith("png") ? [137, 80, 78, 71, 13, 10, 26, 10] : [255, 216, 255],
              ).buffer,
          }),
        },
        error: null,
      }),
    ),
    remove: vi.fn().mockResolvedValue({ error: null }),
  };
  mocks.rpc.mockResolvedValue({ error: null });
  mocks.client.mockReturnValue({
    from: (table: string) =>
      table === "product_images"
        ? { select: () => ({ eq: async () => ({ data: [], error: null }) }) }
        : chain,
    rpc: mocks.rpc,
    storage: { from: () => storage },
  });
});
describe("product server authorization and writes", () => {
  it("rejects unauthenticated mutations and uploads before touching the database", async () => {
    mocks.write.mockRejectedValue(new Error("Sign in"));
    await expect(saveProduct(product)).rejects.toThrow("Sign in");
    await expect(changeProduct(id, "archive")).rejects.toThrow("Sign in");
    await expect(prepareImage(id, "primary", "image/jpeg")).rejects.toThrow("Sign in");
    await expect(cleanupImages([primary])).rejects.toThrow("Sign in");
    expect(mocks.client).not.toHaveBeenCalled();
  });
  it("rejects unauthenticated admin reads", async () => {
    mocks.current.mockResolvedValue({ user: null });
    await expect(listProducts(true)).rejects.toThrow("sign in");
    expect(mocks.client).not.toHaveBeenCalled();
  });
  it("generates separate non-overwriting upload keys for each image", async () => {
    const a = await prepareImage(id, "primary", "image/jpeg");
    const b = await prepareImage(id, "hover", "image/png");
    expect(a.path).toMatch(new RegExp(`^${id}/primary-.*\\.jpg$`));
    expect(b.path).toMatch(new RegExp(`^${id}/hover-.*\\.png$`));
    expect(storage.createSignedUploadUrl).toHaveBeenCalledWith(a.path, { upsert: false });
  });
  it("verifies both image objects before inserting the product", async () => {
    await expect(saveProduct(product)).resolves.toEqual(product);
    expect(storage.download).toHaveBeenCalledWith(primary);
    expect(storage.download).toHaveBeenCalledWith(hover);
    expect(mocks.rpc).toHaveBeenCalledWith("save_product_detail", {
      payload: product,
      expected_updated_at: null,
    });
  });
  it("does not persist a product when its alternate upload is broken", async () => {
    storage.download.mockResolvedValueOnce({ data: null, error: { message: "missing" } });
    await expect(saveProduct(product)).rejects.toThrow("verification");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("rejects external URLs and path traversal", async () => {
    await expect(
      saveProduct({
        ...product,
        images: [{ ...product.images[0]!, image_url: "https://other.example/test.jpg" }],
      }),
    ).rejects.toThrow("VOIX storage");
    await expect(
      saveProduct({
        ...product,
        images: [{ ...product.images[0]!, image_url: base + "../image.jpg" }],
      }),
    ).rejects.toThrow("path");
    expect(storage.download).not.toHaveBeenCalled();
  });
  it("allows image edits and rejects stale concurrent edits", async () => {
    chain["maybeSingle"]!.mockResolvedValue({
      data: {
        ...product,
        primary_image_url: base + "old.jpg",
        hover_image_url: null,
        updated_at: "version1",
      },
      error: null,
    });
    await expect(saveProduct(product, "version0")).rejects.toThrow("another session");
    await saveProduct(product, "version1");
    expect(mocks.rpc).toHaveBeenCalledWith("save_product_detail", {
      payload: product,
      expected_updated_at: "version1",
    });
    expect(storage.download).toHaveBeenCalledTimes(2);
  });
  it("archives without deleting the record", async () => {
    await changeProduct(id, "archive");
    expect(chain["update"]).toHaveBeenCalledWith({
      active: false,
      archived_at: expect.any(String),
    });
  });
  it("recognizes permitted image signatures", () => {
    expect(imageSignature(new Uint8Array([255, 216, 255]), "image/jpeg")).toBe(true);
    expect(imageSignature(new TextEncoder().encode("<script>"), "image/jpeg")).toBe(false);
  });
});
