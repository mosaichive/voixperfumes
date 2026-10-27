import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/cosmetics/$category")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/room-diffusers/$category",
      params: {
        category:
          params.category === "new-arrivals"
            ? "new-arrivals"
            : params.category === "beauty-sets"
              ? "diffuser-sets"
              : "all",
      },
      statusCode: 301,
    });
  },
});
