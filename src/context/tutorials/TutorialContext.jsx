import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

import { getSessionUserId } from '../../services/auth/SessionService'
import { UserPreferencesService } from '../../services/preferences/UserPreferencesService'

/** Tracks which tutorials have been seen, with delayed showing, reset, and the tutorials on/off
 *  setting. */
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
/** Loads seen tutorials from UserPreferencesService and saves dismissals to localStorage and the
 *  database. */
export function TutorialProvider({ children }) {
    const [dismissedTutorials, setDismissedTutorials] = useState([])
    const [activeTutorial, setActiveTutorial] = useState(null)
    const [isLoaded, setIsLoaded] = useState(false)
    const [_tutorialsEnabled, setTutorialsEnabled] = useState(true)
    // Refs let the callbacks, which may run after a delay, see current values without changing
    // identity.
    const dismissedRef = useRef([])
    const tutorialsEnabledRef = useRef(true)
    useEffect(() => {
        const checkTutorialsEnabled = async () => {
            try {
                // Read the user from SessionService, not UserService, so signed-out visits skip
                // the heavy database client.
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
        // The session isn't known when this first runs, so check again on sign-in. Otherwise
        // someone who turned tutorials off would still see them.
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
    // Unlike showTutorial, a trigger that comes before the seen list loads is retried, since mount
    // effects often fire first.
    const triggerTutorial = useCallback(
        (tutorialId, delay = 0) => {
            if (!isLoaded) {
                setTimeout(() => triggerTutorial(tutorialId, delay), 100)
                return
            }
            if (!tutorialsEnabledRef.current) return
            if (dismissedRef.current.includes(tutorialId)) return
            if (delay > 0) {
                // Check again after the delay in case it was dismissed or turned off meanwhile.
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
