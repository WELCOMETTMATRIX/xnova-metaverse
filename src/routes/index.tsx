import { createFileRoute } from "@tanstack/react-router";
import CityWorld from "@/game/CityWorld";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "XNOVA City — Explore, Build & Play" },
      { name: "description", content: "Walk a living 3D city, open XNOVA apps from your phone, and enter rooms and minigames made by players." },
      { property: "og:title", content: "XNOVA City — Explore, Build & Play" },
      { property: "og:description", content: "A 3D metaverse city with a player phone, room creator and minigame editor." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CityWorld,
});
