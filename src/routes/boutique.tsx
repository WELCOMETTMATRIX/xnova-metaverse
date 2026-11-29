import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { BackToCity } from "@/components/shop/BackToCity";

const Boutique = lazy(() => import("@/components/boutique/Boutique"));

export const Route = createFileRoute("/boutique")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Boutique Template — Your 3D Store in XNOVA City" },
      { name: "description", content: "A luxury 3D boutique template: connect your own Printify shop and your products fill the rooms, inside XNOVA City." },
      { property: "og:title", content: "Boutique Template — Your 3D Store in XNOVA City" },
      { property: "og:description", content: "Open your own 3D store in XNOVA City by connecting your Printify shop." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="theme-atelier">
      <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background font-display tracking-[0.4em] text-primary">BOUTIQUE</div>}>
        <Boutique />
      </Suspense>
      <BackToCity />
    </div>
  );
}
