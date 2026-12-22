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

- Every user-facing string goes through `L(english, telugu)` from `src/lib/i18n.tsx`; never ship a string in one language only. Why: the app must work fully in Telugu and English.
- Sign-in uses a synthetic email derived from the mobile number (`src/lib/mobile-login.ts`); never call auth with a raw mobile or collect an email. Why: farmers sign in with mobile number and password.
- Business rules (soil explanation, crop recommendation, yield baseline, voice commands) live as pure functions in `src/lib/*.ts`, tested in `src/test/rules.test.ts`. Why: they must stay testable without the UI.
- Roles are enforced by database policies; client role checks only show or hide screens. Why: the browser reads data directly under row-level security.
