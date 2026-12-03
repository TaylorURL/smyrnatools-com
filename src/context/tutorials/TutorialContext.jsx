import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

import { getSessionUserId } from '../../services/auth/SessionService'
import { UserPreferencesService } from '../../services/preferences/UserPreferencesService'

/**
 * Tutorial dismissal context managing which in-app tutorials have been seen.
 * Supports delayed triggering, per-tutorial reset, and respects the user's
 * global tutorials-enabled preference.
 */
const TutorialContext = createContext({
    activeTutorial: null,
    dismissTutorial: () => {},
    dismissedTutorials: [],
    isMobile: false,
    isTutorialDismissed: () => false,
    resetAllTutorials: () => {},
    resetTutorial: () => {},
    showTutorial: () => {},
    triggerTutorial: () => {}
})
/**
 * Tutorial provider that loads dismissed state from UserPreferencesService on mount,
 * persists dismissals to both localStorage and the database, and provides
 * show/dismiss/trigger/reset methods to the component tree.
 */
export function TutorialProvider({ children }) {
    const [dismissedTutorials, setDismissedTutorials] = useState([])
    const [activeTutorial, setActiveTutorial] = useState(null)
    const [isLoaded, setIsLoaded] = useState(false)
    const [_tutorialsEnabled, setTutorialsEnabled] = useState(true)
    // The show/trigger callbacks are handed out to components that hold onto
    // them across renders, and their delayed paths run after an arbitrary
    // wait. Both read the dismissal list and the enabled flag through refs so
    // they see the current values without the callback identity changing.
    const dismissedRef = useRef([])
    const tutorialsEnabledRef = useRef(true)
    useEffect(() => {
        const checkTutorialsEnabled = async () => {
            try {
                // A preference belongs to a signed-in user, and the session
                // id is the whole of what looking one up takes. Asking
                // SessionService for it rather than UserService keeps the
                // module that builds the database client, the heaviest in the
                // graph, out of a visit with nobody to look anything up for.
                const userId = getSessionUserId()
                if (!userId) return
                const prefs = await UserPreferencesService.getUserPreferences(userId)
                const enabled = prefs?.tutorials !== false
                setTutorialsEnabled(enabled)
                tutorialsEnabledRef.current = enabled
            } catch {}
        }
        checkTutorialsEnabled()
        const handlePrefsChange = (e) => {
            if (e.detail?.key === 'tutorials') {
                const enabled = e.detail.value !== false
                setTutorialsEnabled(enabled)
                tutorialsEnabledRef.current = enabled
                if (!enabled && activeTutorial) {
                    setActiveTutorial(null)
                }
            }
        }
        // A freshly loaded document holds no session. The id reaches memory
        // when AuthContext's whoami round trip answers, and that provider sits
        // above this one, so its effect runs after this one has already asked
        // and found nothing. A restored session and a later sign-in both
        // announce themselves here, and the read has to happen again on the
        // announcement — otherwise the default stands for the whole visit and
        // a reader who turned tutorials off is shown them anyway.
        window.addEventListener('authSuccess', checkTutorialsEnabled)
        window.addEventListener('preferences-updated', handlePrefsChange)
        return () => {
            window.removeEventListener('authSuccess', checkTutorialsEnabled)
            window.removeEventListener('preferences-updated', handlePrefsChange)
        }
    }, [activeTutorial])
    useEffect(() => {
        dismissedRef.current = dismissedTutorials
    }, [dismissedTutorials])
    useEffect(() => {
        const loadDismissed = async () => {
            try {
                const dismissed = await UserPreferencesService.getDismissedTutorials()
                setDismissedTutorials(dismissed || [])
                dismissedRef.current = dismissed || []
            } catch {
                setDismissedTutorials([])
            }
            setIsLoaded(true)
        }
        loadDismissed()
    }, [])
    const isTutorialDismissed = useCallback(
        (tutorialId) => {
            return dismissedTutorials.includes(tutorialId)
        },
        [dismissedTutorials]
    )
    const dismissTutorial = useCallback(async (tutorialId) => {
        await UserPreferencesService.dismissTutorial(tutorialId)
        setDismissedTutorials((prev) => [...prev, tutorialId])
        dismissedRef.current = [...dismissedRef.current, tutorialId]
        setActiveTutorial(null)
    }, [])
    const showTutorial = useCallback(
        (tutorialId) => {
            if (!isLoaded) return
            if (!tutorialsEnabledRef.current) return
            if (dismissedRef.current.includes(tutorialId)) return
            setActiveTutorial(tutorialId)
        },
        [isLoaded]
    )
    // Unlike showTutorial, a trigger fired before the dismissal list arrives
    // is retried rather than dropped: callers trigger from mount effects that
    // frequently beat the initial load, and silently swallowing those would
    // hide the tutorial for the whole visit.
    const triggerTutorial = useCallback(
        (tutorialId, delay = 0) => {
            if (!isLoaded) {
                setTimeout(() => triggerTutorial(tutorialId, delay), 100)
                return
            }
            if (!tutorialsEnabledRef.current) return
            if (dismissedRef.current.includes(tutorialId)) return
            if (delay > 0) {
                // Re-check on the way out of the delay: the user may have
                // dismissed this tutorial or turned tutorials off while it
                // was pending.
                setTimeout(() => {
                    if (!tutorialsEnabledRef.current) return
                    if (!dismissedRef.current.includes(tutorialId)) {
                        setActiveTutorial(tutorialId)
                    }
                }, delay)
            } else {
                setActiveTutorial(tutorialId)
            }
        },
        [isLoaded]
    )
    const resetTutorial = useCallback(async (tutorialId) => {
        await UserPreferencesService.resetTutorial(tutorialId)
        setDismissedTutorials((prev) => prev.filter((id) => id !== tutorialId))
        dismissedRef.current = dismissedRef.current.filter((id) => id !== tutorialId)
    }, [])
    const resetAllTutorials = useCallback(async () => {
        await UserPreferencesService.resetAllTutorials()
        setDismissedTutorials([])
        dismissedRef.current = []
    }, [])
    return (
        <TutorialContext.Provider
            value={{
                activeTutorial,
                dismissTutorial,
                dismissedTutorials,
                isLoaded,
                isTutorialDismissed,
                resetAllTutorials,
                resetTutorial,
                showTutorial,
                triggerTutorial
            }}
        >
            {children}
        </TutorialContext.Provider>
    )
}
/** Hook to access tutorial context (activeTutorial, trigger, dismiss, reset). */
export function useTutorial() {
    return useContext(TutorialContext)
}
export default TutorialContext
