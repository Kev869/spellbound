import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { profileQuery } from "@/hooks/use-book-data";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({ meta: [{ title: "Account — SpellBound" }, { name: "description", content: "Manage your SpellBound account." }, { property: "og:title", content: "Account — SpellBound" }, { property: "og:description", content: "Manage your SpellBound account." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  component: Account,
});

function Account() {
  const { data } = useSuspenseQuery(profileQuery);
  const qc = useQueryClient();
  const prefs = (data.profile?.preferences ?? {}) as Record<string, unknown>;
  const [name, setName] = useState(data.profile?.display_name ?? "");
  const [mode, setMode] = useState(typeof prefs["defaultMode"] === "string" ? String(prefs["defaultMode"]) : "write");
  const [current, setCurrent] = useState("");
  const [pw, setPw] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("profiles").update({ display_name: name, preferences: { ...prefs, defaultMode: mode } }).eq("id", data.id);
      if (error) throw error;
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["profile"] }); toast.success("Saved"); },
    onError: (e) => toast.error(e.message),
  });
  const changePw = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.updateUser({ password: pw, current_password: current } as { password: string });
      if (error) throw error;
    },
    onSuccess: () => { setPw(""); setCurrent(""); toast.success("Password changed"); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-lg space-y-8 px-6 py-12">
        <h1 className="font-display text-5xl">Account</h1>
        <section className="space-y-4 rounded-lg border border-border bg-card p-6">
          <p className="text-sm text-muted-foreground">Signed in as {data.email}</p>
          <div className="space-y-1.5"><Label htmlFor="dn">Pen name</Label><Input id="dn" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="space-y-1.5">
            <Label>Open books in</Label>
            <Select value={mode} onValueChange={setMode}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="write">Writing editor</SelectItem>
                <SelectItem value="book">Open book</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>Save preferences</Button>
        </section>
        <section className="space-y-4 rounded-lg border border-border bg-card p-6">
          <h2 className="font-display text-2xl">Change password</h2>
          <div className="space-y-1.5"><Label htmlFor="cp">Current password</Label><Input id="cp" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="np">New password</Label><Input id="np" type="password" minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <Button variant="secondary" onClick={() => changePw.mutate()} disabled={!pw || changePw.isPending}>Update password</Button>
        </section>
      </main>
    </div>
  );
}
