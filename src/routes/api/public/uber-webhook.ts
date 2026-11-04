import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/uber-webhook")({
  server: { handlers: {
    POST: async ({ request }) => (await import("@/lib/commerce/uber.server")).uberWebhook(request),
  } },
});