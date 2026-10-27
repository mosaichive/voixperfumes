import { createFileRoute, notFound } from "@tanstack/react-router";
import { RoomDiffusersPage, diffuserPages, diffuserMeta } from "@/components/site/RoomDiffusers";
export const Route = createFileRoute("/room-diffusers/$category")({
  beforeLoad: ({ params }) => {
    if (!Object.hasOwn(diffuserPages, params.category)) throw notFound();
  },
  head: ({ params }) => diffuserMeta(diffuserPages[params.category] || "Room Diffusers"),
  component: () => {
    const { category } = Route.useParams();
    return <RoomDiffusersPage category={category} />;
  },
});
