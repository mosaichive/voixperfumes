import { createServerFn } from "@tanstack/react-start";
import { saveTestimoniesSchema } from "./model";

export const getPublicTestimonies = createServerFn({ method: "GET" })
  .handler(async () => (await import("./store.server")).publicTestimonies());
export const getAdminTestimonies = createServerFn({ method: "GET" })
  .handler(async () => (await import("./store.server")).adminTestimonies());
export const saveAdminTestimonies = createServerFn({ method: "POST" })
  .inputValidator(saveTestimoniesSchema)
  .handler(async ({ data }) => (await import("./store.server")).saveTestimonies(data));