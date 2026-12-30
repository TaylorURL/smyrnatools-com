// @ts-ignore
import { getSessionCredentialFields } from '../../services/auth/SessionService'
// @ts-ignore
import { failoverFetch, reachableUrl } from '../../services/database/DatabaseFailoverService'

// @ts-ignore
const EDGE_FUNCTIONS_URL = import.meta.env.REACT_APP_EDGE_FUNCTIONS_URL
// @ts-ignore
const SUPABASE_ANON_KEY = import.meta.env.REACT_APP_SUPABASE_ANON_KEY
const REQUEST_TIMEOUT_MS = 30_000
const DEFAULT_MAX_RETRIES = 2
const DEFAULT_RETRY_DELAY_MS = 1_000
const SESSION_INVALID_EVENT = 'auth:session-invalid'

// Auth endpoints that work without a session. Any other path is skipped when there is no sign of
// a session, since it would only get a 401.
const PUBLIC_AUTH_PATHS = new Set([
    '/auth-service/sign-in',
    '/auth-service/sign-up',
    '/auth-service/sign-out',
    '/auth-service/validate-session',
    '/auth-service/restore-session',
    '/auth-service/refresh-token',
    '/auth-service/delete-session',
    '/auth-service/forgot-password',
    '/auth-service/reset-password',
    '/auth-service/load-profile',
    '/auth-service/whoami'
])

interface SessionCredentials {
    __sessionUserId?: string
    __sessionId?: string
}

interface APIResponse {
    blob?: Blob
    json: Record<string, unknown>
    res: { ok: boolean; status: number }
}

interface PostOptions {
    /** Returns a successful body as `blob` instead of parsing it as JSON. */
    asBlob?: boolean
    headers?: Record<string, string>
    keepalive?: boolean
    maxRetries?: number
    retryDelay?: number
    timeout?: number
}

/** Reads in-memory session credentials for edge function authentication. */
const getSessionCredentials = (): SessionCredentials => getSessionCredentialFields()

/** Whether the readable `smyrna_auth=1` cookie is set: a hint, with no secret, that a session
 *  cookie exists. */
const hasAuthFlagCookie = (): boolean => {
    if (typeof document === 'undefined') return false
    return document.cookie.split(';').some((part) => part.trim().startsWith('smyrna_auth=1'))
}

/** Tells the app the server rejected the session, so it signs the user out. */
const dispatchSessionInvalid = (reason: string): void => {
    try {
        window.dispatchEvent(new CustomEvent(SESSION_INVALID_EVENT, { detail: { reason } }))
    } catch {}
}

/**
 * Builds a plain error response in the same shape as a successful response,
 * so callers never need to handle two different return shapes.
 */
const errorResponse = (message: string, status = 0): APIResponse => ({
    json: { error: message },
    res: { ok: false, status }
})

/** Calls edge functions with a timeout and retries. Never throws: failures return `res.ok` false.
 *  A 401, or no session at all, fires SESSION_INVALID_EVENT once. */
const APIUtility = {
    /** Sends a write with `sendBeacon` as the page closes; plain text needs no CORS preflight. No
     *  reply comes back; it returns whether the browser queued it. */
    beacon(path: string, data?: Record<string, unknown>): boolean {
        if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') return false
        const credentials = getSessionCredentials()
        const hasMemoryCredentials = Boolean(credentials.__sessionUserId && credentials.__sessionId)
        if (!hasMemoryCredentials && !hasAuthFlagCookie()) return false
        try {
            const body = JSON.stringify(hasMemoryCredentials ? { ...data, ...credentials } : (data ?? {}))
            const payload = new Blob([body], { type: 'text/plain;charset=UTF-8' })
            return navigator.sendBeacon(reachableUrl(`${EDGE_FUNCTIONS_URL}${path}`), payload)
        } catch (error) {
            console.error('Failed to queue beacon:', error)
            return false
        }
    },
    async post(path: string, data?: Record<string, unknown>, options: PostOptions = {}): Promise<APIResponse> {
        const url = `${EDGE_FUNCTIONS_URL}${path}`
        const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES
        const retryDelay = options.retryDelay ?? DEFAULT_RETRY_DELAY_MS

        // The session cookie signs in every call. These headers are set only in local
        // development, where the cookie can't cross origins.
        const credentials = getSessionCredentials()
        const hasMemoryCredentials = Boolean(credentials.__sessionUserId && credentials.__sessionId)
        const hasSessionSignal = hasMemoryCredentials || hasAuthFlagCookie()

        // With no session and an endpoint that needs one, skip the call instead of getting a 401.
        if (!hasSessionSignal && !PUBLIC_AUTH_PATHS.has(path)) {
            dispatchSessionInvalid('missing-credentials')
            return errorResponse('Unauthorized', 401)
        }

        const credentialHeaders: Record<string, string> = {}
        if (credentials.__sessionUserId) credentialHeaders['X-User-Id'] = credentials.__sessionUserId
        if (credentials.__sessionId) credentialHeaders['X-Session-Id'] = credentials.__sessionId

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            const isLastAttempt = attempt === maxRetries
            const controller = new AbortController()
            const timeoutMs = options.timeout ?? REQUEST_TIMEOUT_MS
            const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
            try {
                const res = await failoverFetch(url, {
                    body: JSON.stringify(hasMemoryCredentials ? { ...data, ...credentials } : (data ?? {})),
                    credentials: 'include',
                    headers: {
                        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
                        'Content-Type': 'application/json',
                        ...credentialHeaders,
                        ...(options.headers || {})
                    },
                    keepalive: Boolean(options.keepalive),
                    method: 'POST',
                    signal: controller.signal
                })
                // Keep the timeout running while reading the body, which can stall after the headers.
                let json: Record<string, unknown>
                try {
                    if (options.asBlob && res.ok) return { blob: await res.blob(), json: {}, res }
                    json = (await res.json()) as Record<string, unknown>
                } catch (error) {
                    // A body cut off midway (TypeError or AbortError) is retried, not shown as empty.
                    // A body that arrived but isn't JSON becomes `{}`.
                    const err = error as Error
                    if (err instanceof TypeError || err?.name === 'AbortError') throw err
                    console.error('Failed to parse JSON response body:', error)
                    json = {}
                } finally {
                    clearTimeout(timeoutId)
                }
                // A 401 here means the server rejected the session: don't retry; sign the user out.
                if (res.status === 401 && !PUBLIC_AUTH_PATHS.has(path)) {
                    dispatchSessionInvalid('server-rejected')
                    return { json, res }
                }
                return { json, res }
            } catch (error) {
                clearTimeout(timeoutId)
                if (isLastAttempt) {
                    const err = error as Error & { name: string }
                    const message =
                        err.name === 'AbortError'
                            ? 'Request timed out. Please check your connection and try again.'
                            : err.message || 'Network request failed. Please check your connection.'
                    return errorResponse(message)
                }
                await new Promise((resolve) => setTimeout(resolve, retryDelay * (attempt + 1)))
            }
        }
        return errorResponse('Network request failed after multiple attempts.')
    }
}
export default APIUtility
export { APIUtility, SESSION_INVALID_EVENT }
export type { APIResponse, PostOptions }
