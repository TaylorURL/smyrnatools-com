import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

import { SESSION_STORAGE_KEYS } from '../../constants/auth/AuthConstants'
import {
    clearSession,
    getJwtExpiresAt,
    getSessionId,
    getSessionJwt,
    getSessionUserId,
    registerJwtRefresher,
    updateSession
} from '../../services/auth/SessionService'
import { getBrowserMetadata } from '../../utils/devices/BrowserUtility'
import APIUtility, { SESSION_INVALID_EVENT } from '../../utils/network/APIUtility'

const AUTH_FUNCTION = '/auth-service'

// Get a new JWT when the current one has under 10 minutes left (it lasts an hour), so a tab
// waking from sleep usually still has a working token.
const JWT_REFRESH_FLOOR_SECONDS = 600
const JWT_REFRESH_INTERVAL_MS = 60 * 1000
// Focus events fire often; one whoami check per 5 minutes is enough to confirm the session and
// renew the 30-day cookie.
const VISIBILITY_PROBE_THROTTLE_MS = 5 * 60 * 1000

// Shown when sign-in or sign-up never reached the server. The credentials were never judged, so
// the message must not suggest they were wrong, and it must not repeat the browser's own wording
// ("Failed to fetch", "Load failed"), which means nothing to a reader.
const UNREACHED_SERVER_MESSAGE = 'We could not reach the server. Check your connection and try again.'

/** Whether the server answered at all. `APIUtility` returns status 0 once its retries are spent on
 *  a request that never made the network, and an offline browser never sent one; this is the same
 *  distinction the JWT refresher and `whoami` already read. */
function serverAnswered(res) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false
    return Boolean(res) && res.status !== 0
}

/** An auth error carrying whether the server answered, so the sign-in form can tell a refusal from
 *  a request that never arrived. */
function authError(message, reachedServer) {
    const err = new Error(message)
    err.reachedServer = reachedServer
    return err
}

/**
 * Authentication context providing sign-in, sign-up, sign-out, session restoration,
 * credential updates, and profile management to the entire component tree.
 */
const AuthContext = createContext()
/** Hook to access the authentication context (user, loading, error, auth methods). */
export function useAuth() {
    return useContext(AuthContext)
}
function clearAllSessionData() {
    sessionStorage.removeItem(SESSION_STORAGE_KEYS.CACHED_PLANTS)
    sessionStorage.removeItem(SESSION_STORAGE_KEYS.USER_ROLE)
    clearSession()
}

/** Stores a freshly-minted JWT in memory and propagates it to the realtime channel. */
function applyJwt(jwt, expiresInSeconds) {
    if (!jwt) return
    const expiresAt = expiresInSeconds ? Date.now() + expiresInSeconds * 1000 : 0
    updateSession({ expiresAt, jwt })
}

/** Gets a new JWT; returns `{ refreshed, reachedServer }`. Uses `refresh-token` when the ids are in
 *  memory, else `restore-session` with the cookie (a reloaded tab). Offline counts as a failed refresh. */
const REFRESH_UNREACHABLE = { reachedServer: false, refreshed: false }

async function refreshJwtIfPossible() {
    const userId = getSessionUserId()
    if (!userId) return REFRESH_UNREACHABLE
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return REFRESH_UNREACHABLE
    const sessionId = getSessionId()
    const path = sessionId ? `${AUTH_FUNCTION}/refresh-token` : `${AUTH_FUNCTION}/restore-session`
    try {
        const { json, res } = await APIUtility.post(path, sessionId ? { sessionId, userId } : { userId })
        const reachedServer = res.status !== 0
        if (!res.ok || !json?.jwt) return { reachedServer, refreshed: false }
        applyJwt(json.jwt, json.expiresIn)
        return { reachedServer: true, refreshed: true }
    } catch {
        return REFRESH_UNREACHABLE
    }
}

const WHOAMI_UNREACHABLE = { reachedServer: false, userId: null }
const WHOAMI_NO_SESSION = { reachedServer: true, userId: null }

/** Asks the server who the cookie belongs to; returns `{ reachedServer, userId }`. Only a server
 *  answer may end a session, never a request that didn't arrive (status 0 or offline). */
async function whoami() {
    const hasMemory = Boolean(getSessionUserId())
    const hasCookie =
        typeof document !== 'undefined' && document.cookie.split(';').some((p) => p.trim().startsWith('smyrna_auth=1'))
    if (!hasMemory && !hasCookie) return WHOAMI_NO_SESSION
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return WHOAMI_UNREACHABLE
    try {
        const { json, res } = await APIUtility.post(`${AUTH_FUNCTION}/whoami`)
        if (res.status === 0) return WHOAMI_UNREACHABLE
        if (!res.ok || !json?.userId) return WHOAMI_NO_SESSION
        return { reachedServer: true, userId: json.userId }
    } catch {
        return WHOAMI_UNREACHABLE
    }
}
/** Sign-in state for the app. Restores the session from the cookie, keeps the JWT fresh, and
 *  loads the profile a moment after sign-in so it doesn't slow the first render. */
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    // False when the error above came from a request the server never answered, so the form can
    // leave the credentials alone and invite a retry instead.
    const [errorReachedServer, setErrorReachedServer] = useState(true)
    const profileTimerRef = useRef(null)
    // True when a restore got no answer from the server, so the listener below knows to retry.
    const restoreUnreachableRef = useRef(false)

    /**
     * Ends the restore signed out. The server answered and named nobody, so
     * the session really is over and everything held for it goes.
     */
    const endRestoreSignedOut = useCallback(() => {
        restoreUnreachableRef.current = false
        clearAllSessionData()
        setUser(null)
        setLoading(false)
        return false
    }, [])

    /** The request never reached the server, so leave the session as it is (clearing it would sign
     *  the user out over a brief drop). The listener below retries once back online. */
    const holdRestoreForRetry = useCallback(() => {
        restoreUnreachableRef.current = true
        setUser(null)
        setLoading(false)
        return false
    }, [])

    const restoreSession = useCallback(async () => {
        setLoading(true)
        setError(null)
        const { reachedServer, userId } = await whoami()
        if (!reachedServer) return holdRestoreForRetry()
        if (!userId) return endRestoreSignedOut()
        updateSession({ userId })
        try {
            const { json, res } = await APIUtility.post(`${AUTH_FUNCTION}/restore-session`, { userId })
            // Status 0 means the request never reached the network, not that the server said no.
            if (res.status === 0) return holdRestoreForRetry()
            if (json.success && json.user) {
                // No JWT means auth-service has no signing secret set.
                if (json.jwt) applyJwt(json.jwt, json.expiresIn)
                restoreUnreachableRef.current = false
                setUser(json.user)
                window.dispatchEvent(new CustomEvent('authSuccess', { detail: { userId } }))
                setLoading(false)
                return true
            }
            return endRestoreSignedOut()
        } catch {
            // `APIUtility.post` never throws, so an error here says nothing about the session; keep it.
            return holdRestoreForRetry()
        }
    }, [endRestoreSignedOut, holdRestoreForRetry])

    useEffect(() => {
        setLoading(true)
        restoreSession().finally(() => setLoading(false))
        return () => clearTimeout(profileTimerRef.current)
    }, [restoreSession])

    // Retries a restore that never reached the server when the tab comes back online, visible or
    // focused. Nothing else would, so the user would sit on the sign-in screen until they reload.
    useEffect(() => {
        const retryRestore = () => {
            if (!restoreUnreachableRef.current) return
            if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
            restoreSession()
        }
        window.addEventListener('online', retryRestore)
        window.addEventListener('focus', retryRestore)
        document.addEventListener('visibilitychange', retryRestore)
        return () => {
            window.removeEventListener('online', retryRestore)
            window.removeEventListener('focus', retryRestore)
            document.removeEventListener('visibilitychange', retryRestore)
        }
    }, [restoreSession])

    // APIUtility fires this on a 401 or when there are no credentials. Drop the user so the app
    // shows sign-in and background polling stops.
    useEffect(() => {
        const handleSessionInvalid = () => {
            clearAllSessionData()
            setUser(null)
            setLoading(false)
        }
        window.addEventListener(SESSION_INVALID_EVENT, handleSessionInvalid)
        return () => window.removeEventListener(SESSION_INVALID_EVENT, handleSessionInvalid)
    }, [])

    // Lets SessionService get a new JWT when needed, since timers stop while a tab sleeps and the
    // first query after waking could use an expired one.
    useEffect(() => {
        registerJwtRefresher(refreshJwtIfPossible)
        return () => registerJwtRefresher(null)
    }, [])

    // Background JWT refresh. With no JWT (no signing secret set) the tick is skipped rather than
    // calling refresh-token every minute.
    useEffect(() => {
        const tick = () => {
            const existingJwt = getSessionJwt()
            if (!existingJwt) return
            const secondsLeft = (getJwtExpiresAt() - Date.now()) / 1000
            if (secondsLeft > JWT_REFRESH_FLOOR_SECONDS) return
            refreshJwtIfPossible()
        }
        const interval = setInterval(tick, JWT_REFRESH_INTERVAL_MS)
        return () => clearInterval(interval)
    }, [])

    // On wake, check the session before the user clicks anything; each check also renews the 30-day
    // cookie. whoami is in PUBLIC_AUTH_PATHS, so a failure fires SESSION_INVALID_EVENT by hand here.
    useEffect(() => {
        let lastProbeAt = 0
        const probe = async () => {
            if (typeof document === 'undefined') return
            if (document.visibilityState !== 'visible') return
            const hasCookie = document.cookie.split(';').some((part) => part.trim().startsWith('smyrna_auth=1'))
            const hasMemory = Boolean(getSessionUserId())
            if (!hasCookie && !hasMemory) return
            if (Date.now() - lastProbeAt < VISIBILITY_PROBE_THROTTLE_MS) return
            lastProbeAt = Date.now()
            const { reachedServer, userId } = await whoami()
            if (!reachedServer) {
                // No answer means nothing is known, so don't sign out. Reset the throttle so the
                // next event tries again right away.
                lastProbeAt = 0
                return
            }
            if (!userId) {
                window.dispatchEvent(new CustomEvent(SESSION_INVALID_EVENT, { detail: { reason: 'visibility-probe' } }))
                return
            }
            // The JWT may have expired during sleep; renew it now so views reloading on wake use a
            // valid one.
            const secondsLeft = (getJwtExpiresAt() - Date.now()) / 1000
            if (getSessionJwt() && secondsLeft <= JWT_REFRESH_FLOOR_SECONDS) await refreshJwtIfPossible()
        }
        document.addEventListener('visibilitychange', probe)
        window.addEventListener('focus', probe)
        return () => {
            document.removeEventListener('visibilitychange', probe)
            window.removeEventListener('focus', probe)
        }
    }, [])

    const loadUserProfile = useCallback(async (userId) => {
        if (!userId) return
        try {
            const { json } = await APIUtility.post(`${AUTH_FUNCTION}/load-profile`, { userId })
            if (json.profile) {
                setUser((cu) => ({ ...cu, profile: json.profile }))
            }
        } catch {}
    }, [])

    /** Saves the signed-in user; the server already set the cookies. `sessionId` in the body is for
     *  local development, where the cookie can't cross origins. */
    const acceptAuthResponse = useCallback((json) => {
        setUser(json)
        updateSession({ sessionId: json?.sessionId || null, userId: json?.id || null })
        if (json?.jwt) applyJwt(json.jwt, json.expiresIn)
    }, [])

    const signIn = useCallback(
        async (email, password) => {
            setError(null)
            setErrorReachedServer(true)
            setLoading(true)
            try {
                const { browser, os, device, userAgent } = getBrowserMetadata()
                const { res, json } = await APIUtility.post(`${AUTH_FUNCTION}/sign-in`, {
                    browser,
                    device,
                    email,
                    os,
                    password,
                    userAgent
                })
                if (!res.ok) {
                    // A request that never arrived is not a refusal. Reading it as one tells the
                    // reader their password is wrong over a request the server never saw.
                    const reachedServer = serverAnswered(res)
                    const errorMsg = reachedServer
                        ? json?.error || json?.message || 'Invalid email or password'
                        : UNREACHED_SERVER_MESSAGE
                    setError(errorMsg)
                    setErrorReachedServer(reachedServer)
                    setLoading(false)
                    throw authError(errorMsg, reachedServer)
                }
                if (!json?.id) {
                    const errorMsg = 'Sign in failed - invalid response from server'
                    setError(errorMsg)
                    setErrorReachedServer(true)
                    setLoading(false)
                    throw authError(errorMsg, true)
                }
                acceptAuthResponse(json)
                setLoading(false)
                window.dispatchEvent(new CustomEvent('authSuccess', { detail: { userId: json.id } }))
                profileTimerRef.current = setTimeout(() => loadUserProfile(json.id).catch(() => {}), 2000)
                return json
            } catch (e) {
                const reachedServer = e?.reachedServer !== false
                const errorMsg = e.message || 'An unknown error occurred during sign in'
                setError(errorMsg)
                setErrorReachedServer(reachedServer)
                setLoading(false)
                throw authError(errorMsg, reachedServer)
            }
        },
        [acceptAuthResponse, loadUserProfile]
    )
    const signUp = useCallback(
        async (email, password, firstName, lastName) => {
            setError(null)
            setErrorReachedServer(true)
            setLoading(true)
            try {
                const { browser, os, device, userAgent } = getBrowserMetadata()
                const { res, json } = await APIUtility.post(`${AUTH_FUNCTION}/sign-up`, {
                    browser,
                    device,
                    email,
                    firstName,
                    lastName,
                    os,
                    password,
                    userAgent
                })
                if (!res.ok) {
                    const reachedServer = serverAnswered(res)
                    const errorMsg = reachedServer ? json.error || 'Sign up failed' : UNREACHED_SERVER_MESSAGE
                    setError(errorMsg)
                    setErrorReachedServer(reachedServer)
                    setLoading(false)
                    throw authError(errorMsg, reachedServer)
                }
                acceptAuthResponse(json)
                setLoading(false)
                window.dispatchEvent(new CustomEvent('authSuccess', { detail: { userId: json.id } }))
                return json
            } catch (e) {
                setError(e.message)
                setErrorReachedServer(e?.reachedServer !== false)
                setLoading(false)
                throw e
            }
        },
        [acceptAuthResponse]
    )
    const signOut = useCallback(async () => {
        clearTimeout(profileTimerRef.current)
        // Sign-out clears the cookies and deletes the session row. The sessionId in the body is only
        // needed in local development.
        const sessionId = getSessionId()
        await APIUtility.post(`${AUTH_FUNCTION}/sign-out`, sessionId ? { sessionId } : undefined).catch(() => {})
        clearAllSessionData()
        setUser(null)
        window.dispatchEvent(new CustomEvent('authSignOut'))
        return true
    }, [])
    const updateProfile = useCallback(async (userId, firstName, lastName, plantCode) => {
        setError(null)
        setLoading(true)
        try {
            const { res, json } = await APIUtility.post(`${AUTH_FUNCTION}/update-profile`, {
                firstName,
                lastName,
                plantCode,
                userId
            })
            if (!res.ok || !json.success) {
                setError(json.error || 'Update profile failed')
                setLoading(false)
                throw new Error(json.error || 'Update profile failed')
            }
            setUser((cu) => ({ ...cu, profile: json.profile }))
            setLoading(false)
            return true
        } catch (e) {
            setError(e.message)
            setLoading(false)
            throw e
        }
    }, [])
    const updateEmail = useCallback(async (userId, newEmail) => {
        const { res, json } = await APIUtility.post(`${AUTH_FUNCTION}/update-email`, { email: newEmail, userId })
        if (!res.ok) throw new Error(json.error || 'Update email failed')
        setUser((cu) => ({ ...cu, email: newEmail.trim().toLowerCase() }))
        return true
    }, [])
    /** Sets a new password. The current one is checked too, so a stolen cookie can't lock the owner
     *  out. */
    const updatePassword = useCallback(async (userId, newPassword, currentPassword) => {
        const { res, json } = await APIUtility.post(`${AUTH_FUNCTION}/update-password`, {
            currentPassword,
            password: newPassword,
            userId
        })
        if (!res.ok) throw new Error(json.error || 'Update password failed')
        return true
    }, [])
    /** Server-side current-password verification — keeps hashes off the client. */
    const verifyPassword = useCallback(async (userId, currentPassword) => {
        const { res, json } = await APIUtility.post(`${AUTH_FUNCTION}/verify-password`, { currentPassword, userId })
        if (!res.ok) throw new Error(json.error || 'Password verification failed')
        return true
    }, [])
    return (
        <AuthContext.Provider
            value={{
                error,
                errorReachedServer,
                isAuthenticated: !!user,
                loadUserProfile,
                loading,
                restoreSession,
                signIn,
                signOut,
                signUp,
                updateEmail,
                updatePassword,
                updateProfile,
                user,
                verifyPassword
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}
