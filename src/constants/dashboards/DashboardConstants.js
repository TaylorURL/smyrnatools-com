export const DASHBOARD_CACHE_KEY = 'dashboard_assets_cache_v2'
export const DASHBOARD_CACHE_TTL_MS = 120000 // 2 minutes
export const DASHBOARD_REFRESH_INTERVAL_MS = 600000 // 10 minutes
/** Per-user key prefixes for the old-notes prompt: notes kept (localStorage, lasting) and whether
 *  this visit already asked (sessionStorage, so the next visit asks again). */
export const STALE_NOTES_KEPT_KEY = 'stale_notes_kept_v1_'
export const STALE_NOTES_ASKED_KEY = 'stale_notes_asked_v1_'
/** Dashboard numbers before data loads. Every field a view reads must be here, or it is undefined at
 *  first. */
export const INITIAL_STATS = {
    fleetTotal: 0,
    operators: {
        active: 0,
        assigned: 0,
        lightDuty: 0,
        mixerAssigned: 0,
        pending: 0,
        total: 0,
        tractorAssigned: 0,
        training: 0,
        unassigned: 0
    }
}
/** Same contract as INITIAL_STATS, for the region alerts panel. */
export const INITIAL_PLANT_NOTIFICATIONS = {
    pendingOperators: [],
    shopIssue: null,
    trainingOperators: [],
    unassignedOperators: []
}
