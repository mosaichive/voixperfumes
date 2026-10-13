import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/flutterwave/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) =>
        (await import("@/lib/commerce/payments.server")).webhook(request),
    },
  },
});
