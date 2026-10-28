import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/paystack/webhook")({
  server: { handlers: { POST: async ({ request }) => (await import("@/lib/commerce/paystack.server")).paystackWebhook(request) } },
});
