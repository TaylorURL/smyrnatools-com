// @ts-ignore
import {
    JWT_TTL_SECONDS,
    PROFILE_SELECT_FIELDS,
    PROFILES_TABLE,
    SESSIONS_TABLE,
    USERS_TABLE
} from '../constants/AuthConstants.ts'
// @ts-ignore
import { nowISO } from '../utils/AuthUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { mintSessionJwt } from '../utils/JWTUtility.ts'
// @ts-ignore
import {
    buildClearSessionCookieHeaders,
    buildSessionCookieHeaders,
    readSessionCookies,
    respondWithCookies
} from '../utils/SessionCookieUtility.ts'
// @ts-ignore
import { requireAuthenticated, SESSION_EXPIRY_DAYS } from './SessionAuthService.ts'

/* No action makes a session from IDs the caller sends. Sessions come only from
 * `sign-in` and `sign-up`, after the password is checked. */

const SESSION_RESTORE_TIMEOUT = 5000

/** The caller's session ID, read in SessionAuthService's order (cookie, then header or body). Use
 *  it only after requireAuthenticated has passed. */
function presentedSessionId(req: Request, body?: any): string | null {
    const cookies = readSessionCookies(req)
    return cookies.sessionId || req.headers.get('x-session-id') || body?.__sessionId || null
}

export async function handleSignOut(supabase: any, req: Request, headers: Record<string, string>): Promise<Response> {
    const signOutBody = await req.json().catch(() => ({}))
    const signOutSessionId = signOutBody?.sessionId
    const signOutCookies = readSessionCookies(req)
    const signOutUserId = signOutCookies.userId || req.headers.get('x-user-id')
    const sessToDelete = signOutSessionId || signOutCookies.sessionId
    if (sessToDelete && signOutUserId) {
        await supabase
            .from(SESSIONS_TABLE)
            .delete()
            .eq('id', sessToDelete)
            .eq('user_id', signOutUserId)
            .then(() => {})
            .catch(() => {})
    }
    return respondWithCookies({ success: true }, headers, buildClearSessionCookieHeaders())
}

export async function handleRestoreSession(
    supabase: any,
    req: Request,
    headers: Record<string, string>
): Promise<Response> {
    const body = await req.json().catch(() => ({}))
    /* The user comes from the live session, never the body, or anyone could name
     * another user's ID and get their profile. */
    const restoreAuth = await requireAuthenticated(supabase, req, headers, body)
    if (restoreAuth instanceof Response) return jsonResponse({ success: false }, headers)
    const userId = restoreAuth
    const sessionId = presentedSessionId(req, body)

    const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Session restore timed out')), SESSION_RESTORE_TIMEOUT)
    )
    try {
        const { data, error } = await Promise.race([
            supabase.from(USERS_TABLE).select('id, email').eq('id', userId).single(),
            timeoutPromise
        ] as const)
        if ((error as unknown as Error) || !data) return jsonResponse({ success: false }, headers)

        const { data: profile } = await supabase
            .from(PROFILES_TABLE)
            .select(PROFILE_SELECT_FIELDS)
            .eq('id', data.id)
            .single()

        let jwt: string | null = null
        let expiresIn: number | null = null
        if (sessionId) {
            const jwtSecret = Deno.env.get('SUPABASE_JWT_SECRET') ?? Deno.env.get('JWT_SECRET')
            if (jwtSecret) {
                jwt = await mintSessionJwt(data.id, sessionId, jwtSecret, JWT_TTL_SECONDS)
                expiresIn = JWT_TTL_SECONDS
            }
        }
        return jsonResponse(
            {
                success: true,
                user: { id: data.id, email: data.email, profile: profile ?? {} },
                jwt,
                expiresIn
            },
            headers
        )
    } catch {
        return jsonResponse({ success: false }, headers)
    }
}

export async function handleRefreshToken(
    supabase: any,
    req: Request,
    headers: Record<string, string>
): Promise<Response> {
    const { userId, sessionId } = await req.json()
    if (!userId || !sessionId) return errorResponse('userId and sessionId required', headers, 401)
    const { data, error } = await supabase
        .from('users_sessions')
        .select('id, last_active')
        .eq('id', sessionId)
        .eq('user_id', userId)
        .maybeSingle()
    if (error || !data) return errorResponse('Unauthorized', headers, 401)
    if (data.last_active) {
        const lastActive = new Date(data.last_active)
        const expiry = new Date()
        expiry.setDate(expiry.getDate() - SESSION_EXPIRY_DAYS)
        if (lastActive < expiry) return errorResponse('Session expired', headers, 401)
    }
    supabase
        .from('users_sessions')
        .update({ last_active: nowISO() })
        .eq('id', sessionId)
        .then(() => {})
        .catch(() => {})
    // Without a signing secret the refresh still succeeds and returns no JWT.
    const jwtSecret = Deno.env.get('SUPABASE_JWT_SECRET') ?? Deno.env.get('JWT_SECRET')
    if (!jwtSecret) return jsonResponse({ success: true }, headers)
    const jwt = await mintSessionJwt(userId, sessionId, jwtSecret, JWT_TTL_SECONDS)
    return jsonResponse({ jwt, expiresIn: JWT_TTL_SECONDS }, headers)
}

export async function handleDeleteSession(
    supabase: any,
    req: Request,
    headers: Record<string, string>
): Promise<Response> {
    const body = await req.json()
    const { sessionId } = body
    if (!sessionId) return errorResponse('sessionId is required', headers, 400)
    const callerDelete = await requireAuthenticated(supabase, req, headers, body)
    if (callerDelete instanceof Response) return callerDelete
    await supabase.from(SESSIONS_TABLE).delete().eq('id', sessionId).eq('user_id', callerDelete)
    return jsonResponse({ success: true }, headers)
}

export async function handleValidateSession(
    supabase: any,
    req: Request,
    headers: Record<string, string>
): Promise<Response> {
    const { userId, sessionId } = await req.json()
    if (!userId || !sessionId) return jsonResponse({ valid: false }, headers)
    const { data, error } = await supabase
        .from('users_sessions')
        .select('id, last_active')
        .eq('id', sessionId)
        .eq('user_id', userId)
        .maybeSingle()
    if (error || !data) return jsonResponse({ valid: false }, headers)
    // Refresh last_active (fire-and-forget)
    supabase
        .from('users_sessions')
        .update({ last_active: nowISO() })
        .eq('id', sessionId)
        .then(() => {})
        .catch(() => {})
    return jsonResponse({ valid: true, lastActive: data.last_active }, headers)
}

export async function handleWhoami(supabase: any, req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await req.json().catch(() => ({}))
    /* A user ID alone proves nothing; it must match a live session. */
    const whoamiAuth = await requireAuthenticated(supabase, req, headers, body)
    if (whoamiAuth instanceof Response) return whoamiAuth
    const userId = whoamiAuth
    const sessionId = presentedSessionId(req, body)
    if (sessionId) {
        /* Update last_active and renew the cookies, so an active user stays signed
         * in past 30 days. */
        supabase
            .from(SESSIONS_TABLE)
            .update({ last_active: nowISO() })
            .eq('id', sessionId)
            .then(() => {})
            .catch(() => {})
        return respondWithCookies({ userId }, headers, buildSessionCookieHeaders(userId, sessionId))
    }
    return jsonResponse({ userId }, headers)
}
