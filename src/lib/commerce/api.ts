import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { entrySchema, settingsSchema, publicFormSchema, orderSchema, addressSchema } from "./model";
export const getStoreAdmin = createServerFn({ method: "GET" }).handler(async () =>
  (await import("./store.server")).adminData(),
);
export const getStorePublic = createServerFn({ method: "GET" }).handler(async () =>
  (await import("./store.server")).publicData(),
);
export const saveStoreEntry = createServerFn({ method: "POST" })
  .inputValidator(entrySchema)
  .handler(async ({ data }) => (await import("./store.server")).saveEntry(data));
export const saveStoreSettings = createServerFn({ method: "POST" })
  .inputValidator(z.object({ value: settingsSchema, version: z.number().int() }))
  .handler(async ({ data }) => (await import("./store.server")).saveSettings(data));
export const uploadComingSoonImage = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: z.string().max(200), type: z.string(), data: z.string().max(7_500_000) }))
  .handler(async ({ data }) => (await import("./store.server")).uploadComingSoonImage(data));
export const updateStoreOrder = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      version: z.number().int(),
      status: z.enum(["Pending", "Processing", "Shipped", "Completed", "Cancelled"]),
      payment: z.enum(["Unpaid", "Paid", "Refunded"]),
      shipping: z.number().min(0).max(10000).optional(),
    }),
  )
  .handler(async ({ data }) => (await import("./store.server")).updateOrder(data));
export const sendStoreForm = createServerFn({ method: "POST" })
  .inputValidator(publicFormSchema)
  .handler(async ({ data }) => (await import("./store.server")).submitForm(data));
export const submitStoreOrder = createServerFn({ method: "POST" })
  .inputValidator(orderSchema)
  .handler(async ({ data }) => (await import("./store.server")).submitOrder(data));
export const checkStoreCoupon = createServerFn({ method: "POST" })
  .inputValidator(z.object({ code: z.string().max(80), items: orderSchema.shape.items }))
  .handler(async ({ data }) => (await import("./store.server")).couponQuote(data));
export const trackStoreOrder = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      reference: z.string().trim().min(4).max(40),
      email: z.string().trim().email().max(180),
    }),
  )
  .handler(async ({ data }) => (await import("./store.server")).trackOrder(data));
export const recordStoreVisit = createServerFn({ method: "POST" }).handler(async () =>
  (await import("./store.server")).visit(),
);
export const confirmStorePayment = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.string().regex(/^\d{1,30}$/),
      reference: z.string().regex(/^VX[A-F0-9]{16}$/),
    }),
  )
  .handler(async ({ data }) => {
    const server = await import("./store.server");
    server.publicWrite();
    await server.throttle("verify-payment", 20);
    return (await import("./payments.server")).verifyPayment(data.id, data.reference);
  });

export const testStoreSms = createServerFn({ method: "POST" })
  .inputValidator(z.object({ phone: z.string().regex(/^\+[1-9]\d{7,14}$/) }))
  .handler(async ({ data }) => {
    await (await import("../admin/auth.server")).requireAdminWrite();
    await (await import("./store.server")).throttle("test-sms", 3, 3600);
    const sms = await import("./sms.server");
    const config = sms.smsConfig();
    if (!config) throw new Error("Africa's Talking sandbox key is missing. Check AFRICASTALKING_API_KEY in Vercel Production and redeploy.");
    if (config.mode !== "sandbox") throw new Error("This test button only works in sandbox mode.");
    const id = await sms.sendSms(data.phone, "[TEST] VOIX: Order confirmations and delivery updates are connected. This is a sandbox connection test, not a real order.");
    return { message: `Sandbox SMS accepted. Message ID: ${id}. Check the Africa's Talking simulator inbox.` };
  });

export const getUberConnection = createServerFn({ method: "GET" }).handler(async () => {
  if (!(await (await import("../admin/auth.server")).currentAdmin()).user)
    throw new Error("Please sign in as Super Admin.");
  const uber = await import("./uber.server");
  const config = uber.uberConfig();
  return { configured: Boolean(config), mode: config?.mode ?? null, webhookReady: Boolean(process.env["UBER_DIRECT_WEBHOOK_SECRET"]) };
});

export const testUberConnection = createServerFn({ method: "POST" }).handler(async () => {
  await (await import("../admin/auth.server")).requireAdminWrite();
  await (await import("./store.server")).throttle("uber-test", 3, 3600);
  return (await import("./uber.server")).testConnection();
});

export const refreshUberDelivery = createServerFn({ method: "POST" })
  .inputValidator(z.object({ reference: z.string().regex(/^VX[A-F0-9]{16}$/) }))
  .handler(async ({ data }) => {
    await (await import("../admin/auth.server")).requireAdminWrite();
    await (await import("./store.server")).throttle("uber-refresh", 20);
    await (await import("./uber.server")).refreshDelivery(data.reference);
    return { ok: true };
  });

// Quotes do not book a courier or collect payment. Fail closed on unavailable storage/provider.
export const getCheckoutUberQuote = createServerFn({ method: "POST" })
  .inputValidator(addressSchema)
  .handler(async ({ data }) => {
    const store = await import("./store.server");
    store.publicWrite();
    try {
      await store.throttle("uber-quote", 15);
      const uber = await import("./uber.server");
      return { quote: await uber.quote(data), error: null };
    } catch {
      return { quote: null, error: "Uber delivery is currently unavailable for this address." };
    }
  });
