/**
 * Agent tokens: how an unattended tool signs in.
 *
 * A scheduled agent has no browser to hold the session cookies, so it sends
 * `X-Agent-Token: smy_agent_<random>` instead. The token is looked up by its
 * SHA-256 in `users_agent_tokens` and stands for the user it was minted for:
 * the same rights, and every change recorded under that user.
 *
 * Tokens are minted and revoked with `scripts/agent_token.py`, which writes
 * only the hash. A revoked or expired token is refused.
 */

// @ts-ignore
import { createClient } from 'npm:@supabase/supabase-js@2.45.4'

export const AGENT_TOKEN_HEADER = 'x-agent-token'
const TOKENS_TABLE = 'users_agent_tokens'
const TOKEN_PREFIX = 'smy_agent_'
/** Same throttle as a session's `last_active`: the stamp only answers "is
 *  this token still in use", which a five-minute-old value answers as well. */
const TOUCH_INTERVAL_MS = 5 * 60 * 1000

function getAdminClient(): any {
    return createClient(
        // @ts-ignore Deno env
        Deno.env.get('SUPABASE_URL') ?? '',
        // @ts-ignore Deno env
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )
}

async function sha256Hex(value: string): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
    return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
}

/** True when the request carries an agent token at all, valid or not. */
export function hasAgentToken(req: Request): boolean {
    return !!req.headers.get(AGENT_TOKEN_HEADER)
}

/**
 * Resolves the request's agent token to the user it acts for.
 *
 * @returns The user id, or null when the token is malformed, unknown,
 *          revoked or expired.
 */
export async function resolveAgentToken(req: Request): Promise<string | null> {
    const token = (req.headers.get(AGENT_TOKEN_HEADER) ?? '').trim()
    if (!token.startsWith(TOKEN_PREFIX) || token.length < TOKEN_PREFIX.length + 32) return null
    const admin = getAdminClient()
    const { data, error } = await admin
        .from(TOKENS_TABLE)
        .select('id, user_id, expires_at, revoked_at, last_used_at')
        .eq('token_hash', await sha256Hex(token))
        .maybeSingle()
    if (error || !data || data.revoked_at) return null
    const now = Date.now()
    if (data.expires_at && new Date(data.expires_at).getTime() <= now) return null
    const lastUsed = data.last_used_at ? new Date(data.last_used_at).getTime() : 0
    if (now - lastUsed >= TOUCH_INTERVAL_MS) {
        admin
            .from(TOKENS_TABLE)
            .update({ last_used_at: new Date(now).toISOString() })
            .eq('id', data.id)
            .then(() => {})
            .catch(() => {})
    }
    return data.user_id
}
