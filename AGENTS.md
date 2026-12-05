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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- The map (`src/components/coast/CoastMap.tsx`) imports Leaflet and MapLibre, so it loads only through `React.lazy` behind `<ClientOnly>`; never import it statically. Why: those libraries crash server rendering.
- Region figures live in `src/lib/coast-data.ts` and all calculations in `src/lib/coast-model.ts` (pure, tested in `src/test/coast-model.test.ts`); components only display. Why: one place to swap illustrative data for real data.
- The app is dark-only: `:root` and `.dark` share one palette in `src/styles.css`. Why: the dashboard was designed as a dark scientific UI.
- The custom location analyzer's shared types, coordinate parsing and CSV live in `src/lib/location-report.ts` (pure, tested in `src/test/location-report.test.ts`); the AI call is in `src/lib/location-analysis.server.ts`, reached only through the server function in `location-analysis.functions.ts`. Why: keeps the AI key and prompt on the server.
- Report files are built in the browser before the click (`location-report-pdf.ts`, loaded on demand) and saved with `deliverFile` from `src/lib/download.ts`. Why: downloads started after an await are blocked on iOS.
- Leaflet shapes are coloured by CSS classes (`cs-*`) in `src/styles.css`, not inline colours. Why: keeps map colours on the design tokens.
