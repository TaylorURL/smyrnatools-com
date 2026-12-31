import { act, render, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SESSION_STORAGE_KEYS } from '../../../constants/auth/AuthConstants'

// Checks which restore failures end a session (the server says no) and which leave it to retry
// (the request never arrived).

const session = { jwt: null, jwtExpiresAt: 0, sessionId: null, userId: null }
const clearSession = vi.fn(() => {
    session.jwt = null
    session.jwtExpiresAt = 0
    session.sessionId = null
    session.userId = null
})
const updateSession = vi.fn((fields = {}) => {
    if (fields.userId !== undefined) session.userId = fields.userId || null
    if (fields.sessionId !== undefined) session.sessionId = fields.sessionId || null
    if (fields.jwt !== undefined) session.jwt = fields.jwt || null
    if (fields.expiresAt !== undefined) session.jwtExpiresAt = fields.expiresAt || 0
})

vi.mock('../../../services/auth/SessionService', () => ({
    clearSession: (...args) => clearSession(...args),
    getJwtExpiresAt: () => session.jwtExpiresAt,
    getSessionId: () => session.sessionId,
    getSessionJwt: () => session.jwt,
    getSessionUserId: () => session.userId,
    registerJwtRefresher: () => {},
    updateSession: (...args) => updateSession(...args)
}))

const SESSION_INVALID_EVENT = 'auth:session-invalid'
const post = vi.fn()

vi.mock('../../../services/network/APIService', () => ({
    SESSION_INVALID_EVENT,
    default: { beacon: () => true, post: (...args) => post(...args) }
}))

const { AuthProvider } = await import('../AuthContext')
const { useAuth } = await import('../../../hooks/auth/useAuth')

/** A network failure as `APIService.post` reports it: status 0 (Safari says "Load failed"). */
const unreachable = () => ({ json: { error: 'Load failed' }, res: { ok: false, status: 0 } })
/** The server answering that this browser holds no session. */
const noSession = () => ({ json: {}, res: { ok: true, status: 200 } })
const whoamiAnswers = (userId) => ({ json: { userId }, res: { ok: true, status: 200 } })
const restoreAnswers = (userId) => ({
    json: { success: true, user: { id: userId } },
    res: { ok: true, status: 200 }
})

let auth = null

function Probe() {
    auth = useAuth()
    return <div data-testid="user">{auth.user?.id || 'none'}</div>
}

const renderProvider = () =>
    render(
        <AuthProvider>
            <Probe />
        </AuthProvider>
    )

describe('AuthProvider session restore against an unreachable server', () => {
    let invalidations = 0
    const countInvalidation = () => {
        invalidations += 1
    }

    beforeEach(() => {
        vi.clearAllMocks()
        auth = null
        invalidations = 0
        session.jwt = null
        session.jwtExpiresAt = 0
        session.sessionId = null
        session.userId = null
        // The readable cookie set beside the HttpOnly ones: a reloaded tab's only hint of a session.
        document.cookie = 'smyrna_auth=1'
        sessionStorage.setItem(SESSION_STORAGE_KEYS.CACHED_PLANTS, '[]')
        sessionStorage.setItem(SESSION_STORAGE_KEYS.USER_ROLE, 'Manager')
        window.addEventListener(SESSION_INVALID_EVENT, countInvalidation)
    })

    afterEach(() => {
        window.removeEventListener(SESSION_INVALID_EVENT, countInvalidation)
        sessionStorage.clear()
    })

    it('keeps the session when the identity probe never reaches the server', async () => {
        post.mockImplementation(async () => unreachable())
        const { getByTestId } = renderProvider()

        await waitFor(() => expect(auth.loading).toBe(false))
        expect(getByTestId('user').textContent).toBe('none')
        // Nothing was learned, so the cookie, role and plants are all kept for the retry.
        expect(clearSession).not.toHaveBeenCalled()
        expect(sessionStorage.getItem(SESSION_STORAGE_KEYS.USER_ROLE)).toBe('Manager')
        expect(invalidations).toBe(0)
    })

    it('signs out when the server answers that there is no session', async () => {
        post.mockImplementation(async () => noSession())
        renderProvider()

        await waitFor(() => expect(clearSession).toHaveBeenCalled())
        expect(sessionStorage.getItem(SESSION_STORAGE_KEYS.USER_ROLE)).toBeNull()
    })

    it('keeps the session when the restore call itself never reaches the server', async () => {
        post.mockImplementation(async (path) => (path.endsWith('/whoami') ? whoamiAnswers('user-7') : unreachable()))
        renderProvider()

        await waitFor(() => expect(auth.loading).toBe(false))
        expect(clearSession).not.toHaveBeenCalled()
        expect(sessionStorage.getItem(SESSION_STORAGE_KEYS.CACHED_PLANTS)).toBe('[]')
    })

    it('restores the session once the connection comes back', async () => {
        post.mockImplementation(async () => unreachable())
        const { getByTestId } = renderProvider()
        await waitFor(() => expect(auth.loading).toBe(false))
        expect(getByTestId('user').textContent).toBe('none')

        const restored = []
        const onAuthSuccess = (event) => restored.push(event.detail?.userId)
        window.addEventListener('authSuccess', onAuthSuccess)
        post.mockImplementation(async (path) =>
            path.endsWith('/whoami') ? whoamiAnswers('user-7') : restoreAnswers('user-7')
        )
        await act(async () => {
            window.dispatchEvent(new Event('online'))
        })

        await waitFor(() => expect(getByTestId('user').textContent).toBe('user-7'))
        expect(restored).toEqual(['user-7'])
        expect(clearSession).not.toHaveBeenCalled()
        window.removeEventListener('authSuccess', onAuthSuccess)
    })

    it('makes no retry call while no restore is outstanding', async () => {
        post.mockImplementation(async (path) =>
            path.endsWith('/whoami') ? whoamiAnswers('user-7') : restoreAnswers('user-7')
        )
        const { getByTestId } = renderProvider()
        await waitFor(() => expect(getByTestId('user').textContent).toBe('user-7'))
        const callsAfterRestore = post.mock.calls.length

        await act(async () => {
            window.dispatchEvent(new Event('online'))
        })
        expect(post.mock.calls.length).toBe(callsAfterRestore)
    })

    it('does not end a loaded session when the wake-up probe never reaches the server', async () => {
        post.mockImplementation(async (path) =>
            path.endsWith('/whoami') ? whoamiAnswers('user-7') : restoreAnswers('user-7')
        )
        const { getByTestId } = renderProvider()
        await waitFor(() => expect(getByTestId('user').textContent).toBe('user-7'))

        post.mockImplementation(async () => unreachable())
        await act(async () => {
            window.dispatchEvent(new Event('focus'))
        })

        // No answer from the server must not sign the user out.
        expect(invalidations).toBe(0)
        expect(getByTestId('user').textContent).toBe('user-7')
    })

    it('still ends a session the server has dropped on the wake-up probe', async () => {
        post.mockImplementation(async (path) =>
            path.endsWith('/whoami') ? whoamiAnswers('user-7') : restoreAnswers('user-7')
        )
        const { getByTestId } = renderProvider()
        await waitFor(() => expect(getByTestId('user').textContent).toBe('user-7'))

        post.mockImplementation(async () => noSession())
        await act(async () => {
            window.dispatchEvent(new Event('focus'))
        })

        await waitFor(() => expect(invalidations).toBe(1))
    })
})
