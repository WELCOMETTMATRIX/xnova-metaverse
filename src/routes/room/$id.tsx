import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import RoomPlay from "@/game/RoomPlay";
import { getRoom } from "@/game/rooms-api";
import { useSession } from "@/game/session";

const q = (id: string) => ({ queryKey: ["rooms", "one", id], queryFn: async () => { const r = await getRoom(id); if (!r) throw notFound(); return r; } });

export const Route = createFileRoute("/room/$id")({
  ssr: false,
  loader: ({ context, params }) => context.queryClient.ensureQueryData(q(params.id)),
  head: ({ loaderData }) => {
    const t = loaderData ? `${loaderData.title} | XNOVA City` : "Room | XNOVA City";
    const d = loaderData?.description || "A player-made room in XNOVA City.";
    return { meta: [{ title: t }, { name: "description", content: d }, { property: "og:title", content: t }, { property: "og:description", content: d }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] };
  },
  component: PlayRoom,
  notFoundComponent: () => <div className="grid min-h-screen place-items-center text-center"><div><h1 className="text-2xl font-bold">Room not found</h1><p className="text-muted-foreground">It may be private or deleted.</p><Link to="/" className="mt-4 inline-block text-primary">Back to the city</Link></div></div>,
  errorComponent: () => <div className="grid min-h-screen place-items-center">Couldn't load this room.</div>,
});

function PlayRoom() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(q(id));
  const { user } = useSession();
  return (
    <RoomPlay
      key={data.id}
      data={data.data}
      roomId={data.id}
      title={`${data.title} · by ${data.owner_name}`}
      topLeft={
        <>
          <Link to="/" className="glass pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold"><ArrowLeft className="size-4" /> City</Link>
          {user?.id === data.owner_id && <Link to="/create/$id" params={{ id: data.id }} className="pointer-events-auto flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"><Pencil className="size-4" /> Edit</Link>}
        </>
      }
    />
  );
}
