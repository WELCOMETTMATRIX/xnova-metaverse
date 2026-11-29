import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronLeft, Gamepad2, Search, Send, UserPlus, X } from "lucide-react";
import { useSession } from "./session";
import { acceptFriend, addFriend, listFriends, listThread, removeFriend, searchPeople, sendMessage, type Friend } from "./social-api";
import { listMine, listPublished } from "./rooms-api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
const typing = {};

export default function Messages({ close, onSignIn }: { close: () => void; onSignIn: () => void }) {
  const { user } = useSession();
  const [chat, setChat] = useState<Friend | null>(null);
  if (!user) return <div className="mt-8 text-center text-sm"><p className="text-4xl">💬</p><p className="mt-3">Sign in to add friends, text and invite them to play.</p><button onClick={onSignIn} className="mt-4 w-full rounded-xl bg-primary py-2.5 font-semibold text-primary-foreground">Sign in</button></div>;
  return chat ? <Thread me={user.id} friend={chat} back={() => setChat(null)} close={close} /> : <FriendsList me={user.id} open={setChat} />;
}

function FriendsList({ me, open }: { me: string; open: (f: Friend) => void }) {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const friends = useQuery({ queryKey: ["friends", me], queryFn: () => listFriends(me), refetchInterval: 3000 });
  const people = useQuery({ queryKey: ["people", me, q], queryFn: () => searchPeople(q, me), enabled: q.trim().length >= 2 });
  const inval = () => qc.invalidateQueries({ queryKey: ["friends", me] });
  const failed = (e: Error) => toast.error(e.message);
  const add = useMutation({ mutationFn: (id: string) => addFriend(me, id), onSuccess: inval, onError: failed });
  const accept = useMutation({ mutationFn: acceptFriend, onSuccess: inval, onError: failed });
  const remove = useMutation({ mutationFn: removeFriend, onSuccess: inval, onError: failed });
  const known = new Set(friends.data?.map((f) => f.profile.id));
  const incoming = friends.data?.filter((f) => f.status === "pending" && f.incoming) ?? [];
  const accepted = friends.data?.filter((f) => f.status === "accepted") ?? [];
  const outgoing = friends.data?.filter((f) => f.status === "pending" && !f.incoming) ?? [];
  return (
    <div>
      <h3 className="mb-3 text-lg font-semibold">Messages</h3>
      <label className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2"><Search className="size-4 text-white/60" /><input {...typing} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find players by name" aria-label="Find players" className="min-w-0 flex-1 bg-transparent text-sm outline-hidden placeholder:text-white/40" /></label>
      {q.trim().length >= 2 && (
        <div className="mt-2 space-y-1">
          {people.data?.length === 0 && <p className="text-xs text-white/60">No players found.</p>}
          {people.data?.map((p) => (
            <div key={p.id} className="flex items-center gap-2 rounded-xl bg-white/5 p-2"><Avatar name={p.display_name} /><span className="min-w-0 flex-1 truncate text-sm">{p.display_name}</span>
              {known.has(p.id) ? <span className="text-[11px] text-white/50">Added</span> : <button aria-label={`Add ${p.display_name}`} onClick={() => add.mutate(p.id)} className="rounded-full bg-primary p-1.5 text-primary-foreground"><UserPlus className="size-3.5" /></button>}
            </div>
          ))}
        </div>
      )}
      {incoming.length > 0 && <Section title="Friend requests">{incoming.map((f) => (
        <div key={f.friendshipId} className="flex items-center gap-2 rounded-xl bg-white/5 p-2"><Avatar name={f.profile.display_name} /><span className="min-w-0 flex-1 truncate text-sm">{f.profile.display_name}</span>
          <button aria-label="Accept" onClick={() => accept.mutate(f.friendshipId)} className="rounded-full bg-success p-1.5 text-background"><Check className="size-3.5" /></button>
          <button aria-label="Decline" onClick={() => remove.mutate(f.friendshipId)} className="rounded-full bg-white/10 p-1.5"><X className="size-3.5" /></button></div>
      ))}</Section>}
      <Section title={`Friends (${accepted.length})`}>
        {accepted.length === 0 && <p className="text-xs text-white/60">Search above to add friends.</p>}
        {accepted.map((f) => <button key={f.friendshipId} onClick={() => open(f)} className="flex w-full items-center gap-2 rounded-xl bg-white/5 p-2 text-left hover:bg-white/10"><Avatar name={f.profile.display_name} /><span className="min-w-0 flex-1 truncate text-sm font-medium">{f.profile.display_name}</span><span className="text-[11px] text-primary">Chat</span></button>)}
      </Section>
      {outgoing.length > 0 && <Section title="Sent requests">{outgoing.map((f) => <div key={f.friendshipId} className="flex items-center gap-2 rounded-xl bg-white/5 p-2 opacity-70"><Avatar name={f.profile.display_name} /><span className="min-w-0 flex-1 truncate text-sm">{f.profile.display_name}</span><span className="text-[11px]">Pending</span></div>)}</Section>}
    </div>
  );
}

function Thread({ me, friend, back, close }: { me: string; friend: Friend; back: () => void; close: () => void }) {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [picker, setPicker] = useState(false);
  const key = ["thread", me, friend.profile.id];
  const thread = useQuery({ queryKey: key, queryFn: () => listThread(me, friend.profile.id), refetchInterval: 3000 });
  const worlds = useQuery({ queryKey: ["rooms", "invite", me], queryFn: async () => { const [a, b] = await Promise.all([listMine(me), listPublished()]); const m = new Map([...a, ...b].map((r) => [r.id, r])); return [...m.values()]; }, enabled: picker });
  const send = useMutation({ mutationFn: (v: { body: string; room?: string }) => sendMessage(me, friend.profile.id, v.body, v.room), onSuccess: (_, v) => { if (!v.room) setText(""); return qc.invalidateQueries({ queryKey: key }); }, onError: (e) => toast.error(e.message) });
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView(), [thread.data?.length]);
  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex items-center gap-2"><button aria-label="Back to friends" onClick={back}><ChevronLeft className="size-5" /></button><Avatar name={friend.profile.display_name} /><p className="font-semibold">{friend.profile.display_name}</p></div>
      <div className="h-[340px] space-y-1.5 overflow-y-auto rounded-xl bg-black/20 p-2">
        {thread.data?.length === 0 && <p className="mt-6 text-center text-xs text-white/50">Say hi 👋</p>}
        {thread.data?.map((m) => {
          const mine = m.sender_id === me;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-3 py-1.5 text-sm ${mine ? "bg-primary text-primary-foreground" : "bg-white/15"}`}>
                {m.body}
                {m.room_id && <button onClick={() => { const id = m.room_id; if (!id) return; close(); nav({ to: "/room/$id", params: { id } }); }} className={`mt-1 flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${mine ? "bg-black/15" : "bg-primary text-primary-foreground"}`}><Gamepad2 className="size-3" /> Join</button>}
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      {picker && (
        <div className="mt-2 max-h-32 space-y-1 overflow-y-auto rounded-xl bg-white/5 p-1.5">
          {worlds.data?.length === 0 && <p className="p-1 text-xs text-white/60">No worlds yet — build one in Studio.</p>}
          {worlds.data?.filter((r) => r.published).map((r) => <button key={r.id} onClick={() => { send.mutate({ body: `Come play “${r.title}” with me!`, room: r.id }); setPicker(false); }} className="block w-full truncate rounded-lg px-2 py-1 text-left text-xs hover:bg-white/10">🎮 {r.title}</button>)}
        </div>
      )}
      <form className="mt-2 flex items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); const b = text.trim(); if (!b || send.isPending) return; send.mutate({ body: b }); }}>
        <button type="button" aria-label="Invite to play" onClick={() => setPicker((p) => !p)} className="rounded-full bg-white/10 p-2"><Gamepad2 className="size-4 text-primary" /></button>
        <input {...typing} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Message" aria-label="Message" className="min-w-0 flex-1 rounded-full bg-white/10 px-3 py-2 text-sm outline-hidden" />
        <Button size="icon" aria-label="Send" disabled={send.isPending || !text.trim()} className="rounded-full"><Send className="size-4" /></Button>
      </form>
    </div>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="mt-4"><p className="mb-1.5 font-mono text-[10px] tracking-[0.2em] text-white/50">{title.toUpperCase()}</p><div className="space-y-1">{children}</div></div>;
const Avatar = ({ name }: { name: string }) => <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-bold text-primary-foreground">{name.slice(0, 1).toUpperCase()}</span>;
