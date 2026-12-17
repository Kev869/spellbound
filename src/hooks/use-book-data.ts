import { queryOptions, useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Book = Database["public"]["Tables"]["books"]["Row"];
export type Chapter = Database["public"]["Tables"]["chapters"]["Row"];
export type BookUpdate = Database["public"]["Tables"]["books"]["Update"];
export type ChapterUpdate = Database["public"]["Tables"]["chapters"]["Update"];

export const booksQuery = queryOptions({
  queryKey: ["books"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("books")
      .select("id,title,subtitle,author,description,cover_color,cover_image_path,updated_at,created_at,user_id,back_cover_text,settings,toc_settings")
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const bookQuery = (id: string) =>
  queryOptions({
    queryKey: ["book", id],
    queryFn: async () => {
      const [b, c] = await Promise.all([
        supabase.from("books").select("*").eq("id", id).maybeSingle(),
        supabase.from("chapters").select("*").eq("book_id", id).order("position"),
      ]);
      if (b.error) throw b.error;
      if (c.error) throw c.error;
      return { book: b.data, chapters: c.data };
    },
    // Local edits live in this cache while the book is open; drop it on leaving so reopening loads the saved copy.
    staleTime: Infinity,
    gcTime: 2000,
  });

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw new Error("Not signed in");
    const { data, error } = await supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle();
    if (error) throw error;
    return { email: u.user.email ?? "", id: u.user.id, profile: data };
  },
});

/** Signed URL for a private cover image (refreshed hourly). */
export function useCoverUrl(path: string | null) {
  const q = useQuery({
    queryKey: ["cover-url", path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("covers").createSignedUrl(path ?? "", 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  return path ? q.data : undefined;
}

export type SaveState = "saved" | "saving" | "unsaved" | "error";

/**
 * Debounced autosave: queue(key, patch) merges patches per key and writes them after `delay` ms.
 * flush() writes everything now (used on unmount and before the page is hidden).
 */
export function useAutosave(write: (key: string, patch: Record<string, unknown>) => Promise<void>, delay = 900) {
  const pending = useRef(new Map<string, Record<string, unknown>>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [state, setState] = useState<SaveState>("saved");
  const writeRef = useRef(write);
  writeRef.current = write;

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const items = [...pending.current.entries()];
    pending.current.clear();
    if (!items.length) return;
    setState("saving");
    try {
      await Promise.all(items.map(([k, p]) => writeRef.current(k, p)));
      setState(pending.current.size ? "unsaved" : "saved");
    } catch (e) {
      console.error(e);
      for (const [k, p] of items) pending.current.set(k, { ...p, ...pending.current.get(k) });
      setState("error");
    }
  }, []);

  const queue = useCallback((key: string, patch: Record<string, unknown>) => {
    pending.current.set(key, { ...pending.current.get(key), ...patch });
    setState("unsaved");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), delay);
  }, [delay, flush]);

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") void flush(); };
    const onUnload = (e: BeforeUnloadEvent) => { if (pending.current.size) { void flush(); e.preventDefault(); } };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onUnload);
      void flush();
    };
  }, [flush]);

  return { queue, flush, state };
}
