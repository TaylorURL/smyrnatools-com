// The session is two HttpOnly, Secure, SameSite=Lax cookies on `.smyrnatools.com`. A readable
// `smyrna_auth=1` cookie hints at a session for the app; `whoami` is the real check.

const COOKIE_UID = 'smyrna_uid'
const COOKIE_SID = 'smyrna_sid'
const COOKIE_FLAG = 'smyrna_auth'
const COOKIE_DOMAIN = '.smyrnatools.com'
/** 30 days, matching SESSION_EXPIRY_DAYS in SessionAuthService.ts. Each `whoami` call renews the
 *  cookies. */
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

interface CookieOptions {
    httpOnly: boolean
    maxAgeSeconds: number
}

function serializeCookie(name: string, value: string, opts: CookieOptions): string {
    const parts = [
        `${name}=${value}`,
        `Domain=${COOKIE_DOMAIN}`,
        'Path=/',
        `Max-Age=${opts.maxAgeSeconds}`,
        'Secure',
        'SameSite=Lax'
    ]
    if (opts.httpOnly) parts.push('HttpOnly')
    return parts.join('; ')
}

/** The `Set-Cookie` values for a session. Add each with `append`, not `set`. */
export function buildSessionCookieHeaders(userId: string, sessionId: string): string[] {
    return [
        serializeCookie(COOKIE_UID, encodeURIComponent(userId), {
            httpOnly: true,
            maxAgeSeconds: SESSION_MAX_AGE_SECONDS
        }),
        serializeCookie(COOKIE_SID, encodeURIComponent(sessionId), {
            httpOnly: true,
            maxAgeSeconds: SESSION_MAX_AGE_SECONDS
        }),
        serializeCookie(COOKIE_FLAG, '1', { httpOnly: false, maxAgeSeconds: SESSION_MAX_AGE_SECONDS })
    ]
}

/** Returns three Set-Cookie strings that zero out every session cookie. */
export function buildClearSessionCookieHeaders(): string[] {
    return [
        serializeCookie(COOKIE_UID, '', { httpOnly: true, maxAgeSeconds: 0 }),
        serializeCookie(COOKIE_SID, '', { httpOnly: true, maxAgeSeconds: 0 }),
        serializeCookie(COOKIE_FLAG, '', { httpOnly: false, maxAgeSeconds: 0 })
    ]
}

/** Reads the session cookies from the request, URL-decoded when possible. Each is null if absent. */
export function readSessionCookies(req: Request): { userId: string | null; sessionId: string | null } {
    const raw = req.headers.get('cookie') ?? ''
    if (!raw) return { userId: null, sessionId: null }
    const map = new Map<string, string>()
    for (const segment of raw.split(';')) {
        const eq = segment.indexOf('=')
        if (eq < 0) continue
        const name = segment.slice(0, eq).trim()
        const value = segment.slice(eq + 1).trim()
        if (name) map.set(name, value)
    }
    const decode = (v: string | undefined) => {
        if (!v) return null
        try {
            return decodeURIComponent(v)
        } catch {
            return v
        }
    }
    return {
        userId: decode(map.get(COOKIE_UID)),
        sessionId: decode(map.get(COOKIE_SID))
    }
}

/** A JSON response with the given `Set-Cookie` lines. Uses `Headers`, since a plain object can't
 *  hold more than one `Set-Cookie`. */
export function respondWithCookies(
    body: unknown,
    baseHeaders: Record<string, string>,
    setCookieValues: string[],
    status = 200
): Response {
    const responseHeaders = new Headers()
    for (const [k, v] of Object.entries(baseHeaders)) responseHeaders.set(k, v)
    for (const cookie of setCookieValues) responseHeaders.append('Set-Cookie', cookie)
    return new Response(JSON.stringify(body), { status, headers: responseHeaders })
}

export const SESSION_COOKIE_NAMES = { uid: COOKIE_UID, sid: COOKIE_SID, flag: COOKIE_FLAG }
