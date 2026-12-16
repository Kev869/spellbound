<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Manuscript text is one HTML string per chapter (`chapters.content`); every editor reads and writes it through the `bookQuery` cache + `useAutosave` in `src/hooks/use-book-data.ts`. Why: one source of truth keeps the editing modes in sync.
- Book design and contents-page options are JSON on `books.settings` / `books.toc_settings`, typed and defaulted in `src/lib/book-settings.ts` via `mergeWithDefaults`. Why: new options need no migration.
- Book UI lives in `src/components/book/`, one file per panel/view; routes only compose them. Why: features can be added without touching other views.
- Data is read/written from the browser client under RLS (owner-only); cover images go in the private `covers` bucket under `<user_id>/`.
