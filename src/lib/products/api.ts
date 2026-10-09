import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { productInput, imageTypes } from "./model";
export const getProducts = createServerFn({ method: "GET" }).handler(async () =>
  (await import("./store.server")).listProducts(),
);
export const getAdminProducts = createServerFn({ method: "GET" }).handler(async () =>
  (await import("./store.server")).listProducts(true),
);
export const saveLiveProduct = createServerFn({ method: "POST" })
  .inputValidator(z.object({ product: productInput, updatedAt: z.string().optional() }))
  .handler(async ({ data }) =>
    (await import("./store.server")).saveProduct(data.product, data.updatedAt),
  );
export const changeLiveProduct = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ id: z.string().uuid(), action: z.enum(["activate", "deactivate", "archive"]) }),
  )
  .handler(async ({ data }) =>
    (await import("./store.server")).changeProduct(data.id, data.action),
  );
export const prepareProductImage = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      slot: z.enum(["primary", "hover", "gallery"]),
      type: z.enum(imageTypes),
    }),
  )
  .handler(async ({ data }) =>
    (await import("./store.server")).prepareImage(data.id, data.slot, data.type),
  );
export const removeUnusedImages = createServerFn({ method: "POST" })
  .inputValidator(z.array(z.string().max(160)).max(50))
  .handler(async ({ data }) => (await import("./store.server")).cleanupImages(data));

export const getProduct = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().min(1).max(180) }))
  .handler(async ({ data }) => (await import("./store.server")).findProduct(data.slug));

export const quoteCart = createServerFn({ method: "POST" })
  .inputValidator(
    z
      .array(
        z.object({
          product_id: z.string().uuid(),
          variant_id: z.string().uuid().nullable(),
          quantity: z.number().int().min(1).max(1000000),
        }),
      )
      .max(100),
  )
  .handler(async ({ data }) => {
    const products = await (await import("./store.server")).listProducts();
    return (await import("./cart")).resolveCart(products, data);
  });
