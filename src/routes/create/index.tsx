import { createFileRoute } from "@tanstack/react-router";
import Editor from "@/game/Editor";

export const Route = createFileRoute("/create/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Studio — Create a room or minigame | XNOVA" },
      { name: "description", content: "Build your own 3D room or minigame and post it to XNOVA City." },
      { property: "og:title", content: "XNOVA Studio" },
      { property: "og:description", content: "Build your own 3D room or minigame and post it to XNOVA City." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <Editor />,
});
