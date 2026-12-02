import { createFileRoute, Link } from "@tanstack/react-router";
import { useSession } from "@/game/session";
import Editor from "@/game/Editor";

export const Route = createFileRoute("/create/")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { template?: string } => (typeof s["template"] === "string" ? { template: s["template"] } : {}),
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
  component: CreatePage,
});

function CreatePage() {
  const { template } = Route.useSearch();
  const { user, ready } = useSession();
  if (!ready) return <div className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">Loading…</div>;
  if (!user) return <div className="grid min-h-screen place-items-center bg-background p-6 text-center"><div><h1 className="text-2xl font-bold">Sign in to create</h1><p className="mt-2 text-sm text-muted-foreground">Rooms and worlds are saved to your citizen account.</p><div className="mt-4 flex justify-center gap-2"><Link to="/auth" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Sign in</Link><Link to="/" className="rounded-full bg-muted px-4 py-2 text-sm">Back to city</Link></div></div></div>;
  return <Editor {...(template ? { template } : {})} />;
}
