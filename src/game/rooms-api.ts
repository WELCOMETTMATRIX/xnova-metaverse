import { supabase } from "@/integrations/supabase/client";
import { parseRoomData, type RoomData } from "./rooms";
import type { Json } from "@/integrations/supabase/types";

export type RoomRow = { id: string; owner_id: string; owner_name: string; title: string; description: string; kind: string; theme: string; published: boolean; plays: number; updated_at: string; data: RoomData };

const COLS = "id, owner_id, owner_name, title, description, kind, theme, published, plays, updated_at, data";
type Raw = Omit<RoomRow, "data"> & { data: Json };
const map = (r: Raw): RoomRow => ({ ...r, data: parseRoomData(r.data) });

export async function listPublished(): Promise<RoomRow[]> {
  const { data, error } = await supabase.from("rooms").select(COLS).eq("published", true).order("updated_at", { ascending: false }).limit(60);
  if (error) throw error;
  return (data as Raw[]).map(map);
}
export async function listMine(uid: string): Promise<RoomRow[]> {
  const { data, error } = await supabase.from("rooms").select(COLS).eq("owner_id", uid).order("updated_at", { ascending: false });
  if (error) throw error;
  return (data as Raw[]).map(map);
}
export async function getRoom(id: string): Promise<RoomRow | null> {
  const { data, error } = await supabase.from("rooms").select(COLS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? map(data as Raw) : null;
}
export type RoomInput = { title: string; description: string; kind: string; theme: string; published: boolean; data: RoomData; owner_name: string };
export async function saveRoom(uid: string, input: RoomInput, id?: string): Promise<string> {
  const row = { ...input, data: input.data as unknown as NonNullable<Json> };
  if (id) {
    const { error } = await supabase.from("rooms").update(row).eq("id", id);
    if (error) throw error;
    return id;
  }
  const { data, error } = await supabase.from("rooms").insert({ ...row, owner_id: uid }).select("id").single();
  if (error) throw error;
  return data.id;
}
export async function setPublished(id: string, published: boolean) {
  const { error } = await supabase.from("rooms").update({ published }).eq("id", id);
  if (error) throw error;
}
export async function deleteRoom(id: string) {
  const { error } = await supabase.from("rooms").delete().eq("id", id);
  if (error) throw error;
}
