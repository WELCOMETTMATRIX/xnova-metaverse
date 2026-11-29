import { lazy, Suspense, useEffect } from "react";
import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { catalogQuery } from "@/lib/mall-printify.functions";
import { useCart } from "@/lib/cart";
import { useAppearance } from "@/components/mall/appearance";
import { useUI } from "@/components/mall/state";
import { Hud } from "@/components/mall/Hud";
import { Intro } from "@/components/mall/Intro";
import { ProductModal } from "@/components/mall/ProductModal";
import { BackToCity } from "@/components/shop/BackToCity";
import { characterStore } from "@/game/character-store";

// three.js + the whole mall are browser-only: keep them out of the server bundle.
const Scene = lazy(() => import("@/components/mall/Scene"));

export const Route = createFileRoute("/mall")({
  head: () => ({
    meta: [
      { title: "HoloMall — MEMEX CORP Flagship in XNOVA City" },
      { name: "description", content: "Walk the MEMEX CORP 3D flagship as your cute XNOVA character and shop the live Printify catalog." },
      { property: "og:title", content: "HoloMall — MEMEX CORP Flagship in XNOVA City" },
      { property: "og:description", content: "A 3D luxury gallery inside XNOVA City: explore products in person and check out on the official MEMEX store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  component: Mall,
});

function Booting() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-background">
      <p className="font-mono text-xs uppercase tracking-[0.4em] text-primary">Loading the mall…</p>
    </div>
  );
}

function Mall() {
  const { data } = useSuspenseQuery(catalogQuery);
  const products = data.products;
  const phase = useUI((s) => s.phase);
  const openProduct = useUI((s) => s.openProduct);
  const hydrated = useHydrated();

  // Cart and outfit live in this browser; the mall character follows the one chosen in the city.
  useEffect(() => {
    void useCart.persist.rehydrate();
    void Promise.resolve(useAppearance.persist.rehydrate()).then(async () => {
      await characterStore.persist.rehydrate();
      const c = characterStore.getState().character;
      if (c === "boy" || c === "girl") useAppearance.getState().setCharacter(c);
    });
    return useAppearance.subscribe((s, prev) => {
      if (s.character !== prev.character) characterStore.getState().set(s.character);
    });
  }, []);

  const active = openProduct ? products.find((p) => p.id === openProduct) : undefined;

  return (
    <main className="theme-atelier relative h-dvh w-full overflow-hidden bg-background text-foreground">
      {hydrated ? (
        <Suspense fallback={<Booting />}>
          <Scene products={products} />
        </Suspense>
      ) : (
        <Booting />
      )}
      <Hud products={products} {...(data.error ? { error: data.error } : {})} />
      {phase === "intro" && <Intro />}
      {active && <ProductModal product={active} />}
      <BackToCity />
    </main>
  );
}
