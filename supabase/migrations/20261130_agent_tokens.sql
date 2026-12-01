-- Agent tokens: sign-in for unattended tools.
--
-- A scheduled agent (the daily routine that keeps assets in line with what
-- drivers and managers text) has no browser, so it can never hold the session
-- cookies a sign-in sets. An agent token stands in for that session. It belongs
-- to one user, acts with exactly that user's rights, and every change it makes
-- is recorded under that user like any other edit.
--
-- Only a SHA-256 of the token is stored; the token itself is shown once, when
-- it is minted, and never again. A token stops working the moment it is
-- revoked or passes its expiry. `last_used_at` is stamped at most every five
-- minutes, the same as a session's `last_active`.
--
-- Nothing but the service role reads this table: row level security is on with
-- no policies, and anon and authenticated hold no grants.

create table if not exists public.users_agent_tokens (
    id uuid not null default gen_random_uuid(),
    user_id uuid not null,
    label text not null,
    token_hash text not null,
    created_at timestamp with time zone not null default now(),
    last_used_at timestamp with time zone,
    expires_at timestamp with time zone,
    revoked_at timestamp with time zone,
    constraint users_agent_tokens_pkey primary key (id),
    constraint users_agent_tokens_token_hash_key unique (token_hash),
    constraint users_agent_tokens_user_id_fkey foreign key (user_id) references public.users(id) on delete cascade
);

create index if not exists idx_users_agent_tokens_user_id on public.users_agent_tokens using btree (user_id);

alter table public.users_agent_tokens enable row level security;
revoke all on public.users_agent_tokens from anon, authenticated;
