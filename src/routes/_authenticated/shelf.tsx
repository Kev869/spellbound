import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AppHeader } from "@/components/AppHeader";
import { BookCover } from "@/components/book/BookCover";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { booksQuery, profileQuery } from "@/hooks/use-book-data";
import { supabase } from "@/integrations/supabase/client";
import { mergeWithDefaults, DEFAULT_SETTINGS } from "@/lib/book-settings";

export const Route = createFileRoute("/_authenticated/shelf")({
  head: () => ({ meta: [{ title: "My bookshelf — SpellBound" }, { name: "description", content: "Your private bookshelf." }, { property: "og:title", content: "My bookshelf — SpellBound" }, { property: "og:description", content: "Your private bookshelf." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(booksQuery), context.queryClient.ensureQueryData(profileQuery)]),
  component: Shelf,
});

const COLORS = ["#5b1f24", "#1f3a5b", "#2f4a32", "#3d2b52", "#7a4b1c", "#1d1d22"];

function Shelf() {
  const { data: books } = useSuspenseQuery(booksQuery);
  const { data: me } = useSuspenseQuery(profileQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState(me.profile?.display_name ?? "");
  const [description, setDescription] = useState("");

  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.from("books").insert({
        title: title.trim() || "Untitled", author, description,
        cover_color: COLORS[books.length % COLORS.length] ?? "#5b1f24",
      }).select("id").single();
      if (error) throw error;
      const ch = await supabase.from("chapters").insert({ book_id: data.id, position: 0, title: "The Beginning", content: "" });
      if (ch.error) throw ch.error;
      return data.id;
    },
    onSuccess: (id) => {
      void qc.invalidateQueries({ queryKey: ["books"] });
      setOpen(false);
      void navigate({ to: "/books/$bookId", params: { bookId: id } });
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("books").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["books"] }); toast.success("Book deleted"); },
    onError: (e) => toast.error(e.message),
  });

  function submit(e: FormEvent) { e.preventDefault(); create.mutate(); }

  const rows: (typeof books)[] = [];
  for (let i = 0; i < Math.max(books.length + 1, 5); i += 5) rows.push(books.slice(i, i + 5));

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">{me.profile?.display_name ?? "Your"}'s library</p>
            <h1 className="font-display text-5xl">The Bookshelf</h1>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gold-gradient text-primary-foreground"><Plus className="size-4" /> New book</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle className="font-display text-2xl">Start a new book</DialogTitle></DialogHeader>
              <form onSubmit={submit} className="space-y-4">
                <div className="space-y-1.5"><Label htmlFor="bt">Title</Label><Input id="bt" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} /></div>
                <div className="space-y-1.5"><Label htmlFor="ba">Author</Label><Input id="ba" value={author} onChange={(e) => setAuthor(e.target.value)} /></div>
                <div className="space-y-1.5"><Label htmlFor="bd">Description</Label><Textarea id="bd" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
                <Button type="submit" disabled={create.isPending} className="w-full">Create book</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {books.length === 0 && (
          <p className="mb-6 font-serif text-xl italic text-muted-foreground">Your shelf is waiting for its first book.</p>
        )}

        <div className="space-y-14">
          {rows.map((row, ri) => (
            <div key={ri} className="relative">
              <div className="grid grid-cols-2 gap-8 px-6 sm:grid-cols-3 md:grid-cols-5">
                {row.map((b) => {
                  const s = mergeWithDefaults(DEFAULT_SETTINGS, b.settings);
                  return (
                    <div key={b.id} className="group relative">
                      <Link to="/books/$bookId" params={{ bookId: b.id }} className="block transition-transform duration-300 group-hover:-translate-y-2" aria-label={`Open ${b.title}`}>
                        <BookCover title={b.title} subtitle={b.subtitle} author={b.author} color={b.cover_color} imagePath={b.cover_image_path} binding={s.binding} className="aspect-[2/3] w-full text-sm" />
                      </Link>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button aria-label={`Delete ${b.title}`} className="absolute right-1 top-1 rounded bg-background/80 p-1.5 opacity-0 transition group-hover:opacity-100 focus:opacity-100">
                            <Trash2 className="size-3.5" />
                          </button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete “{b.title}”?</AlertDialogTitle>
                            <AlertDialogDescription>This permanently removes the book and all its chapters.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => remove.mutate(b.id)}>Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                      <p className="mt-3 truncate font-serif text-sm text-muted-foreground">{b.title}</p>
                    </div>
                  );
                })}
              </div>
              <div className="-mt-9 h-5 rounded-sm bg-wood shadow-book" style={{ backgroundImage: "linear-gradient(180deg, rgba(255,255,255,.08), rgba(0,0,0,.3))" }} />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
