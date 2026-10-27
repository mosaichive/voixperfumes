import { createFileRoute } from "@tanstack/react-router";
import { RoomDiffusersPage, diffuserMeta } from "@/components/site/RoomDiffusers";
export const Route = createFileRoute("/room-diffusers/")({
  head: () => diffuserMeta("Room Diffusers"),
  component: () => <RoomDiffusersPage />,
});
