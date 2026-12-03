import { useEffect } from 'react'

import { SESSION_STORAGE_KEYS } from '../../constants/auth/AuthConstants'
import { getSessionUserId } from '../../services/auth/SessionService'
import { SESSION_INVALID_EVENT } from '../../utils/network/APIUtility'

const safeSessionStorageRemove = (key) => {
    try {
        sessionStorage.removeItem(key)
    } catch {}
}

const safeSessionStorageSet = (key, value) => {
    try {
        sessionStorage.setItem(key, value)
    } catch {}
}

/** Keeps App.jsx's sign-in state in step with `authSuccess`, `authSignOut` and
 *  `SESSION_INVALID_EVENT`. Only an invalid session sets the "session expired" notice.
 * @param {Function} setSessionChecked - Called with `true` once the initial session restore attempt finishes.
 */
export function useAuthSession(setUserId, setIsGuestOnly, setRolesLoaded, setSelectedView, setSessionChecked) {
    useEffect(() => {
        const initSession = () => {
            const userId = getSessionUserId()
            if (userId) {
                setUserId(userId)
                safeSessionStorageRemove(SESSION_STORAGE_KEYS.SESSION_EXPIRED_BANNER)
            }
            setSessionChecked(true)
        }
        const handleAuthSuccess = (event) => {
            const userId = event.detail?.userId || getSessionUserId()
            if (userId) {
                setUserId(userId)
                safeSessionStorageRemove(SESSION_STORAGE_KEYS.SESSION_EXPIRED_BANNER)
            }
        }
        const handleSignOut = () => {
            safeSessionStorageRemove(SESSION_STORAGE_KEYS.SESSION_EXPIRED_BANNER)
            setUserId(null)
            setSelectedView({ initialStatusFilter: null, view: 'Dashboard' })
            setIsGuestOnly(false)
            setRolesLoaded(false)
        }
        const handleSessionInvalid = () => {
            // The flag has to be in place before user state clears, because
            // clearing it is what mounts the login screen that reads it.
            safeSessionStorageSet(SESSION_STORAGE_KEYS.SESSION_EXPIRED_BANNER, '1')
            setUserId(null)
            setSelectedView({ initialStatusFilter: null, view: 'Dashboard' })
            setIsGuestOnly(false)
            setRolesLoaded(false)
            // This can come before the first restore finishes; go straight to sign-in, not a blank page.
            setSessionChecked(true)
        }
        initSession()
        window.addEventListener('authSuccess', handleAuthSuccess)
        window.addEventListener('authSignOut', handleSignOut)
        window.addEventListener(SESSION_INVALID_EVENT, handleSessionInvalid)
        return () => {
            window.removeEventListener('authSuccess', handleAuthSuccess)
            window.removeEventListener('authSignOut', handleSignOut)
            window.removeEventListener(SESSION_INVALID_EVENT, handleSessionInvalid)
        }
    }, [setUserId, setIsGuestOnly, setRolesLoaded, setSelectedView, setSessionChecked])
}
