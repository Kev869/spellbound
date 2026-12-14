import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SpellBound — write and design your book" },
      { name: "description", content: "Write your manuscript and watch it become a beautifully designed book, page by page." },
      { property: "og:title", content: "SpellBound — write and design your book" },
      { property: "og:description", content: "A writing studio where your manuscript becomes a real-looking book as you write." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Wordmark />
        <Button asChild variant="ghost">
          <Link to={signedIn ? "/shelf" : "/auth"}>{signedIn ? "My bookshelf" : "Sign in"}</Link>
        </Button>
      </header>
      <main className="mx-auto grid max-w-6xl items-center gap-16 px-6 pb-24 pt-10 md:grid-cols-2">
        <div>
          <p className="mb-4 text-sm uppercase tracking-[0.3em] text-muted-foreground">A writing studio for books</p>
          <h1 className="font-display text-6xl font-medium leading-[1.02] md:text-7xl">
            Write the words.<br /><span className="italic text-gold-gradient">See the book.</span>
          </h1>
          <p className="mt-6 max-w-md font-serif text-xl leading-relaxed text-muted-foreground">
            Draft in a calm, distraction-free editor — or write straight onto the pages of your open book.
            Choose paper, type and margins, and watch your manuscript take shape as a real publication.
          </p>
          <div className="mt-10 flex gap-3">
            <Button asChild size="lg" className="bg-gold-gradient text-primary-foreground">
              <Link to={signedIn ? "/shelf" : "/auth"}>{signedIn ? "Open my bookshelf" : "Begin your book"}</Link>
            </Button>
          </div>
        </div>
        <div className="relative mx-auto h-[420px] w-full max-w-[520px]" aria-hidden>
          <div className="absolute inset-x-0 top-6 mx-auto flex h-[360px] w-[500px] max-w-full rounded-sm bg-wood-dark p-2 shadow-book">
            <div className="flex-1 rounded-l-sm bg-paper p-8 font-serif text-[11px] leading-relaxed text-ink">
              <p className="mb-6 text-center font-display text-xs uppercase tracking-[0.3em] opacity-60">Chapter One</p>
              <p className="mb-4 text-center font-display text-2xl">The Lantern Road</p>
              <p className="indent-4">The night the lanterns went out, Mira was the only one in the village still awake, her pen scratching across the last clean page…</p>
            </div>
            <div className="w-px bg-ink/20" />
            <div className="flex-1 rounded-r-sm bg-paper p-8 font-serif text-[11px] leading-relaxed text-ink">
              <p className="indent-4">She had promised herself one more line. Then another. By the time the bells rang the hour, the story had a shape — and a door she hadn't noticed before.</p>
              <p className="mt-3 indent-4">Somewhere beyond the hill, a light flickered back.</p>
              <p className="absolute bottom-10 right-12 text-[10px] opacity-50">2</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
