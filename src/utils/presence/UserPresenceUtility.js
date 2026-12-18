import { detectDeviceType } from '../devices/DeviceUtility'
import { getRoleColor } from '../roles/RoleColorUtility'

/** Time (ms) after which a presence record / active-device entry is considered stale. */
export const STALE_THRESHOLD = 5 * 60 * 1000

/** Interval (ms) between heartbeat pings for the current user. */
export const HEARTBEAT_INTERVAL_MS = 30000

/** Ms before a heartbeat is dropped; with HEARTBEAT_MAX_RETRIES the worst case stays well under
 *  HEARTBEAT_INTERVAL_MS, so only one ping is ever pending. */
export const HEARTBEAT_TIMEOUT_MS = 10000

/** Extra heartbeat attempts after a dropped connection. One attempt a second later keeps `last_seen`
 *  current across a brief drop, and the worst case stays inside HEARTBEAT_INTERVAL_MS. */
export const HEARTBEAT_MAX_RETRIES = 1

/** Ms before the online list reads again after a failed read, so a brief drop doesn't leave the
 *  list showing who was online before it. */
export const ONLINE_LIST_RETRY_DELAY_MS = 1500

/** Ms before the online list tries again after a read that already failed twice. A drop lasting
 *  several seconds outlives both attempts, and the next read would otherwise come only from the
 *  next presence change or the minute timer, leaving the list showing who was online before it. */
export const ONLINE_LIST_RECOVERY_DELAY_MS = 5000

/** How many recovery reads a run of failures gets before the list waits for the minute timer
 *  again, so a connection that stays down is not read over and over. */
export const ONLINE_LIST_RECOVERY_ATTEMPTS = 3

/** Throttle window (ms) so user-activity events don't spam the server. */
export const ACTIVITY_THROTTLE_MS = 30000

/** Interval (ms) for stale-record cleanup + listener refresh. */
export const CLEANUP_INTERVAL_MS = 60000

/** Lowercase role name to colour, from `getRoleColor` so it matches role badges. */
export function buildRoleColorMap(roles) {
    if (!roles?.length) return {}
    return Object.fromEntries(
        roles.filter((role) => role?.name).map((role) => [role.name.toLowerCase(), getRoleColor(role)])
    )
}

/** Pull a region code out of a user profile, preferring the first entry of `regions`. */
export function extractRegionCode(profile) {
    if (!profile) return null
    if (Array.isArray(profile.regions) && profile.regions.length > 0) return profile.regions[0]
    return profile.region_code || profile.regionCode || null
}

/** Normalize a roles payload (strings or `{ name }` objects) into a flat list of role names. */
export function extractRoleNames(rolesData) {
    if (!Array.isArray(rolesData)) return []
    return rolesData.map((r) => (typeof r === 'string' ? r : (r?.name ?? null))).filter(Boolean)
}

/**
 * Sorted list of device types active within `STALE_THRESHOLD`. When `isSelf` is true,
 * the current detected device is always included. Falls back to `['desktop']` if empty.
 */
export function getActiveDevices(activeDevices, isSelf) {
    const now = Date.now()
    const recentDevices =
        activeDevices && typeof activeDevices === 'object'
            ? Object.entries(activeDevices)
                  .filter(([, timestamp]) => timestamp && now - new Date(timestamp).getTime() < STALE_THRESHOLD)
                  .map(([type]) => type)
            : []
    if (isSelf) {
        const current = detectDeviceType()
        if (!recentDevices.includes(current)) recentDevices.push(current)
    }
    if (recentDevices.length === 0) recentDevices.push('desktop')
    return recentDevices.sort()
}
