import { supabase } from "@/integrations/supabase/client";

export type Profile = { id: string; display_name: string };
export type Friend = { friendshipId: string; status: "pending" | "accepted"; incoming: boolean; profile: Profile };
export type Message = { id: string; sender_id: string; recipient_id: string; body: string; room_id: string | null; created_at: string };

export async function searchPeople(q: string, me: string): Promise<Profile[]> {
  const { data, error } = await supabase.rpc("search_citizens", { _q: q });
  if (error) throw error;
  return (data ?? []).filter((p) => p.id !== me);
}

export async function listFriends(me: string): Promise<Friend[]> {
  const { data, error } = await supabase.from("friendships").select("id, requester_id, addressee_id, status").order("created_at", { ascending: false }).limit(500);
  if (error) throw error;
  const ids = data.map((f) => (f.requester_id === me ? f.addressee_id : f.requester_id));
  if (!ids.length) return [];
  const { data: profs, error: e2 } = await supabase.from("profiles").select("id, display_name").in("id", ids);
  if (e2) throw e2;
  const byId = new Map(profs.map((p) => [p.id, p]));
  return data.map((f) => {
    const other = f.requester_id === me ? f.addressee_id : f.requester_id;
    return { friendshipId: f.id, status: f.status as Friend["status"], incoming: f.addressee_id === me, profile: byId.get(other) ?? { id: other, display_name: "Citizen" } };
  });
}

export async function addFriend(me: string, other: string) {
  if (me === other) throw new Error("You cannot add yourself.");
  const existing = (await listFriends(me)).find((f) => f.profile.id === other);
  if (existing) return;
  const { error } = await supabase.from("friendships").insert({ requester_id: me, addressee_id: other });
  if (error && error.code !== "23505") throw error;
}
export async function acceptFriend(id: string) {
  const { data, error } = await supabase.from("friendships").update({ status: "accepted" }).eq("id", id).select("id").single();
  if (error) throw error;
  if (!data) throw new Error("Friend request is no longer available.");
}
export async function removeFriend(id: string) {
  const { error } = await supabase.from("friendships").delete().eq("id", id);
  if (error) throw error;
}
export async function listThread(me: string, other: string): Promise<Message[]> {
  const { data, error } = await supabase.from("messages").select("id, sender_id, recipient_id, body, room_id, created_at")
    .or(`and(sender_id.eq.${me},recipient_id.eq.${other}),and(sender_id.eq.${other},recipient_id.eq.${me})`)
    .order("created_at", { ascending: true }).limit(200);
  if (error) throw error;
  return data;
}
export async function sendMessage(me: string, to: string, body: string, roomId?: string) {
  const { error } = await supabase.from("messages").insert({ sender_id: me, recipient_id: to, body, ...(roomId ? { room_id: roomId } : {}) });
  if (error) throw error;
}
