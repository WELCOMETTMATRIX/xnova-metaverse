import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import Editor from "@/game/Editor";
import { getRoom } from "@/game/rooms-api";

const q = (id: string) => ({ queryKey: ["rooms", "one", id], queryFn: async () => { const r = await getRoom(id); if (!r) throw notFound(); return r; } });

export const Route = createFileRoute("/create/$id")({
  ssr: false,
  loader: ({ context, params }) => context.queryClient.ensureQueryData(q(params.id)),
  head: () => ({ meta: [{ title: "Edit room | XNOVA Studio" }, { name: "description", content: "Edit your XNOVA room." }, { property: "og:title", content: "XNOVA Studio" }, { property: "og:description", content: "Edit your XNOVA room." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { name: "robots", content: "noindex" }] }),
  component: EditRoom,
  notFoundComponent: () => <div className="grid min-h-screen place-items-center text-center"><div><h1 className="text-2xl font-bold">Room not found</h1><Link to="/" className="mt-4 inline-block text-primary">Back to the city</Link></div></div>,
  errorComponent: () => <div className="grid min-h-screen place-items-center">Couldn't load this room.</div>,
});

function EditRoom() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(q(id));
  return <Editor key={data.id} room={data} />;
}
