import APIUtility from '../../utils/network/APIUtility'
import { Database } from '../database/DatabaseService'

const PRESENCE_FUNCTION = '/user-presence-service'

/** Activity writes use `keepalive` so a click that leaves the page can't cancel them, and no
 *  retries, since the next activity replaces them anyway. */
export const ACTIVITY_WRITE_OPTIONS = { keepalive: true, maxRetries: 0 }

/** Posts to a presence endpoint and says whether it worked. Offline it returns false without
 *  sending; the next tick will catch up. */
export async function postPresence(endpoint, body = {}, options) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false
    const { res } = await APIUtility.post(`${PRESENCE_FUNCTION}${endpoint}`, body, options)
    return res.ok
}

let _hasActiveDevicesCol = null
/** Checks once whether `users_presence` has `active_devices`; device tracking is skipped if not.
 *  Only an answer from the server is remembered: a read lost to a dropped connection says nothing
 *  about the column, and remembering it as absent would turn device tracking off for the rest of
 *  the visit. */
export async function checkActiveDevicesCol() {
    if (_hasActiveDevicesCol !== null) return _hasActiveDevicesCol
    try {
        const { error } = await Database.from('users_presence').select('active_devices').limit(0)
        _hasActiveDevicesCol = !error
        return _hasActiveDevicesCol
    } catch (err) {
        console.error('Failed to check active_devices column:', err)
        return false
    }
}

export async function mergeActiveDevice(userId, device, options) {
    const hasCol = await checkActiveDevicesCol()
    if (!hasCol) return
    try {
        await postPresence('/merge-device', { device, userId }, options)
    } catch (err) {
        console.error('Failed to merge active device:', err)
    }
}

/** Reads the presence rows for the online list. A dropped connection comes back from `Database`
 *  either as an `error` or as a thrown fetch failure, so both are returned in the one shape the
 *  caller retries on. */
export async function readPresenceRows(cols, activeSince) {
    try {
        return await Database.from('users_presence')
            .select(cols)
            .or(`is_online.eq.true,last_activity.gte.${activeSince}`)
            .order('last_activity', { ascending: false })
    } catch (err) {
        return { data: null, error: err }
    }
}

/** Marks the user offline as the page closes, with `sendBeacon` (no CORS preflight needed), or
 *  `fetch` if the beacon isn't available. */
export function sendOfflineOnClose(userId) {
    if (APIUtility.beacon(`${PRESENCE_FUNCTION}/set-offline`, { userId })) return
    postPresence('/set-offline', { userId }, { keepalive: true, maxRetries: 0 }).catch((err) =>
        console.error('Failed to set offline on beforeunload:', err)
    )
}
