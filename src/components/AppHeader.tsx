import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, LogOut, User } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";

export function AppHeader({ children }: { children?: ReactNode }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-4 px-4">
        <Wordmark className="text-xl" />
        <div className="flex min-w-0 flex-1 items-center gap-3">{children}</div>
        <Button asChild variant="ghost" size="sm"><Link to="/shelf"><BookOpen className="size-4" /> Bookshelf</Link></Button>
        <Button asChild variant="ghost" size="icon" aria-label="Account"><Link to="/account"><User className="size-4" /></Link></Button>
        <Button variant="ghost" size="icon" aria-label="Sign out" onClick={() => void signOut()}><LogOut className="size-4" /></Button>
      </div>
    </header>
  );
}
