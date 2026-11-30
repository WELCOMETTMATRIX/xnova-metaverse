import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/game/session";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in | XNOVA City" }, { name: "description", content: "Sign in to build, save and post rooms in XNOVA City." }, { property: "og:title", content: "Sign in | XNOVA City" }, { property: "og:description", content: "Sign in to build, save and post rooms." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AuthPage,
});

const G = () => <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { user, ready } = useSession();
  useEffect(() => {
    if (ready && user) void nav({ to: "/", replace: true });
  }, [ready, user, nav]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setFormError(null);
    try {
      if (mode === "up") {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (!data.session) { toast.success("Check your email to confirm your account."); return; }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      nav({ to: "/" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sign-in failed";
      setFormError(message);
      toast.error(message);
    } finally { setBusy(false); }
  };
  const social = async (p: "google" | "lovable") => {
    setBusy(true);
    setFormError(null);
    try {
      const r = await lovable.auth.signInWithOAuth(p, { redirect_uri: `${window.location.origin}/auth/callback` });
      if (r.error) throw r.error;
      if (r.redirected) return;
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) throw error ?? new Error("Sign-in did not complete. Please try again.");
      await nav({ to: "/", replace: true });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Sign-in failed. Please try again.";
      setFormError(message);
      toast.error(message);
    } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-[radial-gradient(80%_60%_at_50%_0%,oklch(0.38_0.1_50),oklch(0.16_0.015_260))] p-6">
      <div className="glass w-full max-w-sm rounded-3xl p-8">
        <Link to="/" className="font-display text-xl font-bold">XNOVA <span className="text-primary">CITY</span></Link>
        <h1 className="mt-6 text-2xl font-bold">{mode === "in" ? "Welcome back" : "Create your citizen"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Save, post and manage your rooms and games.</p>
        <div className="mt-6 space-y-2">
          <Button type="button" disabled={busy} variant="outline" onClick={() => social("google")} className="h-10 w-full"><G /> Continue with Google</Button>
          <Button type="button" disabled={busy} variant="outline" className="h-10 w-full" onClick={() => social("lovable")}><LovableMark /> Continue with Lovable</Button>
        </div>
        {formError && <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">{formError}</p>}
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
        <form onSubmit={submit} className="space-y-3">
          <Input type="email" required placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input type="password" required minLength={6} placeholder="Password" aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" disabled={busy} className="h-10 w-full">{mode === "in" ? "Sign in" : "Sign up"}</Button>
        </form>
        <button onClick={() => setMode(mode === "in" ? "up" : "in")} className="mt-4 w-full text-center text-sm text-muted-foreground hover:text-foreground">{mode === "in" ? "New here? Create an account" : "Have an account? Sign in"}</button>
      </div>
    </div>
  );
}
