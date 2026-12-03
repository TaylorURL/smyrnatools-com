import { CacheUtility } from '../../utils/caches/CacheUtility'
import { detectPlatformType } from '../../utils/devices/DeviceUtility'
import APIUtility from '../../utils/network/APIUtility'
import { fetchRelease } from '../../utils/network/NetworkUtility'
import { getSessionUserId } from '../auth/SessionService'

const PREFS_FUNCTION = '/user-preferences-service'
const TUTORIAL_STORAGE_KEY = 'dismissed_tutorials'
const VERSION_CACHE_KEY = 'app:version'
const VERSION_CACHE_TTL_MS = 60_000

/** The user for tutorial calls; null before sign-in, so those calls always write localStorage too. */
const getTutorialUserId = () => getSessionUserId()

/** Parses a stored tutorial list, yielding [] for anything that isn't a JSON array. */
function safeParseTutorialList(raw) {
    if (!raw) return []
    try {
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

/** Saved user settings: filters, accent colours, tutorials and install-prompt history. Seen
 *  tutorials are also kept in localStorage and combined with the server's list. */
class UserPreferencesService {
    /** Fetches all stored preferences for a user. */
    static async getUserPreferences(userId) {
        if (!userId) throw new Error('User ID is required')
        const { res, json } = await APIUtility.post('/user-preferences-service/get', { userId })
        if (!res.ok) throw new Error(json?.error || 'Failed to fetch user preferences')
        return json?.data ?? null
    }
    /** Accent colours for many users as `{ userId: '#hex' | null }`. Components should use
     *  `UserAccentService`, not this. */
    static async getAccentColors(userIds) {
        if (!Array.isArray(userIds) || userIds.length === 0) return {}
        const { res, json } = await APIUtility.post('/user-preferences-service/get-accents', { userIds })
        if (!res.ok) throw new Error(json?.error || 'Failed to fetch accent colors')
        return json?.data ?? {}
    }
    /** Persists the filter configuration to restore the next time a list view opens. */
    static async saveLastViewedFilters(userId, filters) {
        if (!userId) throw new Error('User ID is required')
        if (!filters) throw new Error('Filters are required')
        const response = await APIUtility.post('/user-preferences-service/save-last-viewed-filters', {
            filters,
            userId
        })
        if (!response.res.ok || response.json?.success !== true)
            throw new Error(response.json?.error || 'Failed to save last viewed filters')
        return true
    }
    /**
     * Marks a tutorial as dismissed in both localStorage and the database.
     * Always returns true (fails gracefully if the DB write fails).
     */
    static async dismissTutorial(tutorialId) {
        const dismissed = safeParseTutorialList(localStorage.getItem(TUTORIAL_STORAGE_KEY))
        if (!dismissed.includes(tutorialId)) {
            dismissed.push(tutorialId)
            localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(dismissed))
        }
        try {
            const userId = getTutorialUserId()
            if (!userId) return true
            await APIUtility.post(`${PREFS_FUNCTION}/dismiss-tutorial`, { tutorialId, userId })
            return true
        } catch {
            return true
        }
    }

    /**
     * Returns the merged set of dismissed tutorial IDs from localStorage and the database.
     * Falls back to localStorage-only if the DB query fails.
     */
    static async getDismissedTutorials() {
        const localDismissed = safeParseTutorialList(localStorage.getItem(TUTORIAL_STORAGE_KEY))
        try {
            const userId = getTutorialUserId()
            if (!userId) return localDismissed
            const { json } = await APIUtility.post(`${PREFS_FUNCTION}/get-dismissed-tutorials`, { userId })
            const dbDismissed = json?.data || []
            return [...new Set([...localDismissed, ...dbDismissed])]
        } catch {
            return localDismissed
        }
    }

    /** Resets all tutorial dismissals for the current user (localStorage + database). */
    static async resetAllTutorials() {
        localStorage.removeItem(TUTORIAL_STORAGE_KEY)
        try {
            const userId = getTutorialUserId()
            if (!userId) return true
            const { json } = await APIUtility.post(`${PREFS_FUNCTION}/reset-all-tutorials`, { userId })
            return json?.success !== false
        } catch (err) {
            console.error('Exception in resetAllTutorials:', err)
            return false
        }
    }

    /** Resets a single tutorial's dismissal status for the current user. */
    static async resetTutorial(tutorialId) {
        const localList = safeParseTutorialList(localStorage.getItem(TUTORIAL_STORAGE_KEY))
        const filtered = localList.filter((id) => id !== tutorialId)
        localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(filtered))
        try {
            const userId = getTutorialUserId()
            if (!userId) return true
            const { json } = await APIUtility.post(`${PREFS_FUNCTION}/reset-tutorial`, { tutorialId, userId })
            return json?.success !== false
        } catch (err) {
            console.error('Exception in resetTutorial:', err)
            return false
        }
    }

    /** The live app version from `/release.json`, skipping the browser cache. A failure gives ''
     *  and is cached too, so it isn't retried too often. */
    static async getVersion() {
        const cached = CacheUtility.get(VERSION_CACHE_KEY)
        if (cached) return cached
        try {
            const { ok, version } = await fetchRelease()
            if (!ok) throw new Error('failed')
            return CacheUtility.set(VERSION_CACHE_KEY, version, VERSION_CACHE_TTL_MS)
        } catch {
            return CacheUtility.set(VERSION_CACHE_KEY, '', VERSION_CACHE_TTL_MS)
        }
    }

    /** Whether the install prompt is due. True if the request fails; false with no user id. */
    static async shouldShowPrompt(userId, promptType) {
        if (!userId) return false
        try {
            const { json } = await APIUtility.post(`${PREFS_FUNCTION}/should-show-prompt`, { promptType, userId })
            return json?.show !== false
        } catch (err) {
            console.error('Error in shouldShowPrompt:', err)
            return true
        }
    }

    /** Saves the user's prompt choice (`installed`, `dismissed_forever` or `remind_later`). Never
     *  throws; failures return `{ success: false, error }`. */
    static async recordPromptAction(userId, promptType, action, deviceType = null) {
        if (!userId) return { error: 'No user ID', success: false }
        try {
            const { json } = await APIUtility.post(`${PREFS_FUNCTION}/record-prompt-action`, {
                action,
                deviceType,
                promptType,
                userId
            })
            if (!json?.success) {
                console.error('Error recording prompt action:', json?.error)
                return { error: json?.error, success: false }
            }
            return { data: json.data, success: true }
        } catch (err) {
            console.error('Error in recordPromptAction:', err)
            return { error: err, success: false }
        }
    }

    /** Convenience shorthand for recording an "installed" action. */
    static async markAsInstalled(userId, promptType, deviceType) {
        return UserPreferencesService.recordPromptAction(userId, promptType, 'installed', deviceType)
    }

    /** Convenience shorthand for recording a "dismissed_forever" action. */
    static async dismissForever(userId, promptType, deviceType) {
        return UserPreferencesService.recordPromptAction(userId, promptType, 'dismissed_forever', deviceType)
    }

    /** Convenience shorthand for recording a "remind_later" action. */
    static async remindLater(userId, promptType, deviceType) {
        return UserPreferencesService.recordPromptAction(userId, promptType, 'remind_later', deviceType)
    }

    /** Detects the user's device type from the user-agent string. */
    static detectDeviceType() {
        return detectPlatformType()
    }

    /** True when running as an installed app, not a browser tab. Each check covers a different
     *  platform (standard, Safari, Android). */
    static isStandalone() {
        return (
            window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone ||
            document.referrer.includes('android-app://')
        )
    }

    /** False once the app is installed — there is nothing left to prompt for. */
    static canShowInstallPrompt() {
        return !UserPreferencesService.isStandalone()
    }
}
export { UserPreferencesService }
