import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { AuthChangeEvent, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export const SessionCtx = createContext<{ user: User | null; ready: boolean }>({ user: null, ready: false });

/** The app's only auth listener. */
export function SessionProvider({ children, onChange }: { children: ReactNode; onChange?: (event: "SIGNED_IN" | "SIGNED_OUT" | "USER_UPDATED") => void }) {
  const [state, setState] = useState<{ user: User | null; ready: boolean }>({ user: null, ready: false });
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState({ user: data.session?.user ?? null, ready: true }));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      setState({ user: session?.user ?? null, ready: true });
      onChange?.(event);
    });
    return () => data.subscription.unsubscribe();
  }, [onChange]);
  return <SessionCtx.Provider value={state}>{children}</SessionCtx.Provider>;
}
export const useSession = () => useContext(SessionCtx);
export const displayName = (u: User | null) => (u?.user_metadata?.["full_name"] as string | undefined) ?? u?.email?.split("@")[0] ?? "Citizen";
