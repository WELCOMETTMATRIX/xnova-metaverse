import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { normalizeLook, type CitizenLook } from "./citizen";
import { useSession } from "./session";

export type CitizenProfile = CitizenLook & { id: string; display_name: string; avatar_url: string };
export async function getProfile(id: string): Promise<CitizenProfile | null> {
  const { data, error } = await supabase.from("profiles").select("id, display_name, avatar_url, robot_style, robot_color, character").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? { ...data, ...normalizeLook(data) } : null;
}
export function useCitizen() {
  const { user } = useSession();
  return useQuery({ queryKey: ["citizen", user?.id], queryFn: () => user ? getProfile(user.id) : Promise.resolve(null), enabled: !!user });
}
export async function photoUrl(path: string): Promise<string> {
  if (!path) return "";
  const { data, error } = await supabase.storage.from("citizen-photos").createSignedUrl(path, 3600);
  if (error) throw error;
  return data.signedUrl;
}