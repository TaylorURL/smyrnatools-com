# Smyrna Tools

Internal operations app for Smyrna Ready Mix. Managers track mixers, tractors, trailers, heavy equipment, pickups, operators and plants. Everything sits behind a company sign-in; the only public pages are login, privacy, terms and contact.

## Stack

- React 19 with React Router, Vite and Tailwind CSS, hosted on Vercel. A merge to `main` deploys the site.
- Supabase: the browser reads Postgres through PostgREST under row level security.
- The app talks to Supabase at `db.smyrnatools.com`. When that can't be reached, `DatabaseFailoverService` moves requests to `hzudmeptzciqukwlroos.supabase.co` for two minutes at a time: HTTP through the `/supabase-direct` rewrite in `vercel.json` so the session cookies still go along, and the live socket directly.
- Privileged work runs in Deno edge functions under `supabase/functions/`, one per area (`auth-service`, `mixer-service`, `operator-service`, `plant-service` and so on), with shared code in `_shared/`.
- A merge to `main` deploys each edge function that changed, and `supabase/config.toml` holds its `verify_jwt`. A folder name is the live URL (`/functions/v1/<name>`), so never rename one.

## Assets and notes

- `BaseAssetService` does CRUD, history, comments, issues and verification once for every asset type. Each type passes a config and adds thin typed methods.
- Change summaries come from `ai-service`, which calls the xAI API on the server so the key never reaches the browser, and falls back to Claude when Grok is unset or fails.
- Comments and open issues age. After 30 days the popups flag them and the dashboard asks the note's writer and its plant's managers whether it still applies.
- After three months a nightly `pg_cron` job marks what is left resolved and sets `auto_resolved`, so the popup can say it timed out. Nothing is deleted, and a resolved issue never expires.
- Whether a note is permanent is chosen in the create form. A database trigger refuses any later change to it.

## Run

Needs Node 22 or newer and a Supabase project.

```bash
npm install
cp .env.example .env
npm start                  # http://localhost:3000
npm run build
npm test                   # Vitest
npm run supabase -- start  # local Supabase stack through the CLI
```

The React app reads four variables from `.env`:

- `REACT_APP_SUPABASE_URL`: Supabase project URL
- `REACT_APP_SUPABASE_ANON_KEY`: Supabase publishable key
- `REACT_APP_EDGE_FUNCTIONS_URL`: base URL for the edge functions
- `REACT_APP_SENTRY_DSN`: Sentry error reporting

The rest of `.env.example` is for the edge functions and the Sentry source map upload.

## Other files

- `Auth.md`: read before touching sign-in, sessions, tokens, cookies or role permissions.
- `Design.md`: read before any visual change.
