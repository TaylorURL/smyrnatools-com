/** Holds the session in memory only; the HttpOnly cookie is the real session. `userId` comes from
 *  whoami; the session id headers are only for local development, where cookies can't cross origins. */

// Clear old localStorage keys so a leftover value isn't mistaken for a live session.
try {
    if (typeof window !== 'undefined') {
        window.localStorage.removeItem('smyrnaSessionUserId')
        window.localStorage.removeItem('smyrnaSessionId')
    }
} catch {}

let currentJwt = null
let currentJwtExpiresAt = 0
let currentSessionUserId = null
let currentSessionId = null

let realtimeAuthApplier = null
let jwtRefresher = null
let pendingJwtRefresh = null
let lastRejectedJwt = null
let refreshRetryBlockedUntil = 0

// Treat a token this close to expiry as expired, so it can't expire on the way to the server.
const JWT_EXPIRY_MARGIN_MS = 30 * 1000

// After a refresh that never reached the server, wait this long before trying again, so every
// query doesn't start one while offline.
const JWT_REFRESH_RETRY_COOLDOWN_MS = 5 * 1000

/** DatabaseService registers how to put the JWT on the live socket (avoiding an import loop). It
 *  is called at once with the current JWT. */
export const registerRealtimeAuthApplier = (applier) => {
    realtimeAuthApplier = typeof applier === 'function' ? applier : null
    if (realtimeAuthApplier) realtimeAuthApplier(currentJwt)
}

const applyRealtimeAuth = () => {
    if (realtimeAuthApplier) {
        try {
            realtimeAuthApplier(currentJwt)
        } catch {}
    }
}

/** Updates the given session fields; a missing key is left alone, a falsy one cleared. The socket
 *  gets the JWT again only when it changes. */
export const updateSession = ({ jwt, expiresAt, userId, sessionId } = {}) => {
    let jwtChanged = false
    if (jwt !== undefined) {
        const next = jwt || null
        if (next !== currentJwt) {
            currentJwt = next
            jwtChanged = true
        }
    }
    if (expiresAt !== undefined) currentJwtExpiresAt = expiresAt || 0
    if (userId !== undefined) currentSessionUserId = userId || null
    if (sessionId !== undefined) currentSessionId = sessionId || null
    if (jwtChanged) applyRealtimeAuth()
}

/** Clears every session field, dropping realtime back to anon auth. */
export const clearSession = () => {
    const hadJwt = currentJwt !== null
    currentJwt = null
    currentJwtExpiresAt = 0
    currentSessionUserId = null
    currentSessionId = null
    lastRejectedJwt = null
    refreshRetryBlockedUntil = 0
    if (hadJwt) applyRealtimeAuth()
}

/** AuthContext registers how to get a new JWT (avoiding an import loop). It returns
 *  `{ refreshed, reachedServer }`, so a refusal can be told from a request that never arrived. */
export const registerJwtRefresher = (refresher) => {
    jwtRefresher = typeof refresher === 'function' ? refresher : null
}

/** True when a JWT is held but has reached (or is about to reach) its expiry. */
const isSessionJwtExpired = () =>
    Boolean(currentJwt) && currentJwtExpiresAt > 0 && Date.now() >= currentJwtExpiresAt - JWT_EXPIRY_MARGIN_MS

/** Reads the refresher's answer. An error or no answer counts as never reaching the server, so
 *  the token can be retried. */
const readRefreshResult = (result) => {
    if (result === true) return { reachedServer: true, refreshed: true }
    return { reachedServer: Boolean(result?.reachedServer), refreshed: Boolean(result?.refreshed) }
}

/** Runs the refresher, or joins one already running, so many queries at once share one refresh. */
const startJwtRefresh = () => {
    if (!pendingJwtRefresh) {
        pendingJwtRefresh = Promise.resolve()
            .then(() => jwtRefresher())
            .then(readRefreshResult)
            .catch(() => readRefreshResult(null))
            .finally(() => {
                pendingJwtRefresh = null
            })
    }
    return pendingJwtRefresh
}

/** Returns the JWT, getting a new one first if it expired (timers stop while a tab sleeps, so the
 *  regular refresh may not have run). */
export const ensureFreshJwt = async () => {
    if (!currentJwt || !jwtRefresher || !isSessionJwtExpired()) return currentJwt
    await startJwtRefresh()
    return currentJwt
}

/** Replaces a JWT the server refused (requests or socket joins), since the local clock can be wrong.
 *  One try per refused token; a try that never reached the server is retried after a cooldown. */
export const refreshRejectedJwt = async (rejectedJwt) => {
    if (!currentJwt || !jwtRefresher) return currentJwt
    if (rejectedJwt !== currentJwt || lastRejectedJwt === rejectedJwt) return currentJwt
    if (Date.now() < refreshRetryBlockedUntil) return currentJwt
    const { reachedServer } = await startJwtRefresh()
    if (reachedServer) {
        lastRejectedJwt = rejectedJwt
        refreshRetryBlockedUntil = 0
    } else {
        refreshRetryBlockedUntil = Date.now() + JWT_REFRESH_RETRY_COOLDOWN_MS
    }
    return currentJwt
}

export const getSessionJwt = () => currentJwt
export const getJwtExpiresAt = () => currentJwtExpiresAt
export const getSessionUserId = () => currentSessionUserId
export const getSessionId = () => currentSessionId

/** Session fields for the request body. Both are undefined except in local development. */
export const getSessionCredentialFields = () => ({
    __sessionId: currentSessionId || undefined,
    __sessionUserId: currentSessionUserId || undefined
})
