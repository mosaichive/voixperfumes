import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/cosmetics/")({
  beforeLoad: () => {
    throw redirect({ to: "/room-diffusers", statusCode: 301 });
  },
});
