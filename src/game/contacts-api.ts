import { supabase } from "@/integrations/supabase/client";
import { listFriends } from "./social-api";

export type Contact = { id: string; name: string; number: string | null };

export async function myNumber(me: string): Promise<string | null> {
  const { data, error } = await supabase.from("phone_numbers").select("number").eq("user_id", me).maybeSingle();
  if (error) throw error;
  return data?.number ?? null;
}
/** Accepted friends with their numbers; RLS only reveals numbers of accepted friends. */
export async function listContacts(me: string): Promise<Contact[]> {
  const friends = (await listFriends(me)).filter((f) => f.status === "accepted");
  if (!friends.length) return [];
  const { data, error } = await supabase.from("phone_numbers").select("user_id, number").in("user_id", friends.map((f) => f.profile.id));
  if (error) throw error;
  const nums = new Map(data.map((r) => [r.user_id, r.number]));
  return friends.map((f) => ({ id: f.profile.id, name: f.profile.display_name, number: nums.get(f.profile.id) ?? null })).sort((a, b) => a.name.localeCompare(b.name));
}
