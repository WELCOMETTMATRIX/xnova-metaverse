import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense, useEffect } from "react";
import { catalogQuery } from "@/lib/mall-printify.functions";
import { useCart } from "@/lib/cart";

const Boutique = lazy(() => import("@/components/boutique/Boutique"));

export const Route = createFileRoute("/boutique")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Boutique — 3D Store Template in XNOVA City" },
      { name: "description", content: "A luxury 3D boutique template stocked with the live store catalog: walk the Men, Women and Accessories rooms as your own citizen." },
      { property: "og:title", content: "Boutique — 3D Store Template in XNOVA City" },
      { property: "og:description", content: "Walk a luxury 3D boutique as your own XNOVA citizen and shop real products." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  errorComponent: () => <div className="theme-atelier grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">The boutique couldn't load. Refresh to try again.</div>,
  notFoundComponent: () => <div className="theme-atelier grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">Not found.</div>,
  component: Index,
});

function Index() {
  const { data } = useSuspenseQuery(catalogQuery);
  useEffect(() => { void useCart.persist.rehydrate(); }, []);
  return (
    <div className="theme-atelier">
      <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background font-display tracking-[0.4em] text-primary">BOUTIQUE</div>}>
        <Boutique store={data.products} {...(data.error ? { error: data.error } : {})} />
      </Suspense>
    </div>
  );
}
