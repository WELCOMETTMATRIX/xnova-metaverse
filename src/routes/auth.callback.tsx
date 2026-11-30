import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/auth/callback")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Finishing sign in | XNOVA City" },
      { name: "description", content: "Complete your secure return to XNOVA City." },
      { property: "og:title", content: "Finishing sign in | XNOVA City" },
      { property: "og:description", content: "Complete your secure return to XNOVA City." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthCallback,
});

/** Public OAuth return page. SessionProvider remains the app's only auth-state listener. */
function AuthCallback() {
  const nav = useNavigate();
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    const finish = async () => {
      // Let the browser client consume the returned OAuth credentials, then validate the user.
      await supabase.auth.getSession();
      const { data, error } = await supabase.auth.getUser();
      if (!active) return;
      if (error || !data.user) {
        setError(error?.message ?? "Sign-in did not complete. Please try again.");
        return;
      }
      await nav({ to: "/", replace: true });
    };
    void finish();
    return () => { active = false; };
  }, [nav]);
  return (
    <main className="grid min-h-screen place-items-center bg-background p-6">
      <div className="glass w-full max-w-sm rounded-3xl p-8 text-center">
        <p className="font-display text-xl font-bold">XNOVA <span className="text-primary">CITY</span></p>
        {error ? (
          <>
            <h1 className="mt-6 text-xl font-semibold">Sign-in needs another try</h1>
            <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>
            <Button asChild className="mt-6 w-full"><Link to="/auth">Back to sign in</Link></Button>
          </>
        ) : (
          <p role="status" className="mt-6 text-sm text-muted-foreground">Finishing your sign-in…</p>
        )}
      </div>
    </main>
  );
}
