# Sign-in and sessions

- Supabase Auth is not used. `auth-service` checks the password (PBKDF2 at 600,000 rounds; a weaker old hash is rehashed on a good login) and writes a row to `users_sessions`.
- The session rides in two `HttpOnly`, `Secure`, `SameSite=Lax` cookies on `.smyrnatools.com`, so the app and the database subdomain share them. A third cookie holds nothing secret and only tells the frontend it is probably signed in.
- For the database, `auth-service` mints an HS256 JWT with `role: authenticated` and the session id. The anon role is locked out at the table level, so the key in the bundle reads nothing on its own.
- `DatabaseService` wraps `fetch` so every REST and Storage call carries the current JWT, re-mints it on expiry and replays once on a rejection. Keep the JWT in memory only; never store it.
- Every edge function checks the session through `supabase/functions/_shared/services/SessionAuthService.ts`: a rolling 30-day inactivity window on `users_sessions`. `last_active` is written at most every five minutes, because stamping it on every call adds write and vacuum load the window never needs.
- Unattended and service-to-service calls use `X-Internal-Token`, compared in constant time, so a leaked service-role key is not enough on its own.

## Agent tokens

- An agent with no browser signs in with an agent token sent in `X-Agent-Token`. It belongs to one user and acts with that user's rights, so its changes land in history under that user.
- Only the token's SHA-256 is stored, in `users_agent_tokens`. A revoked or expired token is refused outright; it never falls back to cookies.
- `scripts/AgentTokenService.py` mints, lists and revokes tokens through the Supabase CLI login, and can put a new token straight into the macOS keychain so it is never printed.

## Roles

Roles carry named permissions such as `region.select.all` and `detailview.delete`. They decide the regions, plants and actions a user gets.
