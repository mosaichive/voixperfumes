import { z } from "zod";

export const testimonialSchema = z.object({
  id: z.string().uuid(),
  country: z.string().trim().min(1).max(80),
  quote: z.string().trim().min(1).max(2000),
  author: z.string().trim().min(1).max(100),
  rating: z.number().int().min(1).max(5),
});
export const testimonySectionSchema = z.object({
  enabled: z.boolean(),
  eyebrow: z.string().trim().min(1).max(100),
  heading: z.string().trim().min(1).max(180),
  items: z.array(testimonialSchema).max(100),
});
export const saveTestimoniesSchema = z.object({
  value: testimonySectionSchema,
  version: z.number().int().nonnegative().nullable(),
});
export type Testimonial = z.infer<typeof testimonialSchema>;
export type TestimonySection = z.infer<typeof testimonySectionSchema>;
export const testimonySlug = "homepage-testimonials";
export const testimonyRecordId = "00000000-0000-4000-9000-000000000001";
export const defaultTestimonies: TestimonySection = {
  enabled: true,
  eyebrow: "In their words",
  heading: "Loved in over 15 countries.",
  items: [
    ["United Kingdom", "The Vatican is unlike anything in my collection. People stop me to ask what I’m wearing.", "Adwoa M."],
    ["United States", "Deeper Than Words lasts all day and dries down into something truly beautiful.", "Marcus T."],
    ["Nigeria", "Finally, luxury perfumery that smells like home. The craftsmanship is undeniable.", "Chiamaka O."],
    ["Ghana", "I started with the Discovery Set and ended up buying three full bottles.", "Kwame A."],
    ["France", "A niche house that stands beside the great Parisian names. Exceptional.", "Élodie R."],
    ["Canada", "Scent Of A Queen is elegant, warm and unforgettable. My signature now.", "Naomi B."],
  ].map(([country, quote, author], i) => ({
    id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    country: country ?? "", quote: quote ?? "", author: author ?? "", rating: 5,
  })),
};