// The session check every non-public edge function must run first: the user ID, or a 401. A
// request with an agent token (AgentTokenService.ts) is judged on the token alone.

// @ts-ignore
import { createClient } from 'npm:@supabase/supabase-js@2.45.4'
// @ts-ignore
import { hasAgentToken, resolveAgentToken } from './AgentTokenService.ts'
// @ts-ignore
import { errorResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { readSessionCookies } from '../utils/SessionCookieUtility.ts'

const SESSIONS_TABLE = 'users_sessions'
/** How old `last_active` may get before a request updates it. Expiry is in days, so minutes are
 *  close enough, and updating on every call wastes database writes. */
const SESSION_TOUCH_INTERVAL_MS = 5 * 60 * 1000
/** A session stays valid while it was used within this many days. */
export const SESSION_EXPIRY_DAYS = 30

/** A service-role client, since callers can't read the sessions table. Without the key it falls
 *  back to anon, and every check fails safely. */
function getAdminClient(): any {
    return createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )
}

/** Reads the session from cookies, then X-User-Id / X-Session-Id headers, then body fields. The
 *  fallbacks are for local development, where cookies don't reach the API. */
function extractSessionCredentials(req: Request, body?: any): { userId: string | null; sessionId: string | null } {
    const fromCookies = readSessionCookies(req)
    if (fromCookies.userId && fromCookies.sessionId) return fromCookies
    const userId = fromCookies.userId || req.headers.get('x-user-id') || body?.__sessionUserId || null
    const sessionId = fromCookies.sessionId || req.headers.get('x-session-id') || body?.__sessionId || null
    return { userId, sessionId }
}

/** Returns a 403 if the body's `userId` names a different user than the session. A missing one
 *  passes.
 * @returns null when the claim is consistent with the session, else a 403 Response.
 */
export function requireSameUser(
    claimedUserId: unknown,
    authenticatedUserId: string,
    headers: Record<string, string>
): Response | null {
    if (claimedUserId === undefined || claimedUserId === null || claimedUserId === '') return null
    if (claimedUserId === authenticatedUserId) return null
    return errorResponse('Forbidden: cannot act on behalf of another user', headers, 403)
}

/**
 * Validates the caller's session against the users_sessions table.
 *
 * @returns The authenticated userId (string) on success, or a 401 Response on failure.
 */
export async function requireAuthenticated(
    _supabase: any,
    req: Request,
    headers: any,
    body?: any
): Promise<string | Response> {
    // A token that fails is a refusal, not a cue to try the cookies: an agent
    // whose token was revoked must stop, not fall through to a session.
    if (hasAgentToken(req)) return (await resolveAgentToken(req)) ?? errorResponse('Unauthorized', headers, 401)
    let { userId, sessionId } = extractSessionCredentials(req, body)
    if (!userId || !sessionId) {
        try {
            const b = await req.clone().json()
            userId = userId || b?.__sessionUserId
            sessionId = sessionId || b?.__sessionId
        } catch {}
    }
    if (!userId || !sessionId) return errorResponse('Unauthorized', headers, 401)
    const admin = getAdminClient()
    const { data, error } = await admin
        .from(SESSIONS_TABLE)
        .select('id, last_active')
        .eq('id', sessionId)
        .eq('user_id', userId)
        .maybeSingle()
    if (error || !data) return errorResponse('Unauthorized', headers, 401)
    const now = Date.now()
    let lastActiveMs: number | null = null
    if (data.last_active) {
        const lastActive = new Date(data.last_active)
        lastActiveMs = lastActive.getTime()
        const expiryDate = new Date()
        expiryDate.setDate(expiryDate.getDate() - SESSION_EXPIRY_DAYS)
        if (lastActive < expiryDate) return errorResponse('Session expired', headers, 401)
    }
    // Update last_active in the background, at most once per interval; a failure here is ignored.
    if (lastActiveMs === null || now - lastActiveMs >= SESSION_TOUCH_INTERVAL_MS) {
        admin
            .from(SESSIONS_TABLE)
            .update({ last_active: new Date(now).toISOString() })
            .eq('id', sessionId)
            .then(() => {})
            .catch(() => {})
    }
    return userId
}
