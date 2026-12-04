import { createClient } from '@supabase/supabase-js'

import APIUtility from '../../utils/network/APIUtility'
import { ensureFreshJwt, getSessionJwt, refreshRejectedJwt, registerRealtimeAuthApplier } from '../auth/SessionService'
import { failoverFetch, FailoverWebSocket } from './DatabaseFailoverService'

const databaseUrl = import.meta.env.REACT_APP_SUPABASE_URL
const databaseKey = import.meta.env.REACT_APP_SUPABASE_ANON_KEY

/** Sends every Supabase request with the current session JWT as `Authorization` (`apikey` stays).
 *  It renews an expired JWT first, and on a refusal replaces it and sends the request again. */
const sessionJwtFetch = async (input, init = {}) => {
    const jwt = await ensureFreshJwt()
    if (!jwt) {
        // Without a session the server would only answer 401, so answer it here and keep the
        // console free of failed requests while sign-in restores.
        return new Response(JSON.stringify({ code: 'PGRST301', message: 'Not authenticated' }), {
            headers: { 'Content-Type': 'application/json' },
            status: 401,
            statusText: 'Unauthorized'
        })
    }
    const mergedHeaders = new Headers(init.headers || {})
    if (input instanceof Request) {
        const requestHeaders = new Headers(input.headers)
        requestHeaders.forEach((value, key) => {
            if (!mergedHeaders.has(key)) mergedHeaders.set(key, value)
        })
    }
    mergedHeaders.set('Authorization', `Bearer ${jwt}`)
    // Taken before the request goes out: a Request carries its body as a
    // stream, and the first send consumes it, so a replay needs the copy.
    const replayInput = input instanceof Request ? input.clone() : input
    const response = await failoverFetch(input, { ...init, headers: mergedHeaders })
    if (response.status !== 401) return response
    const replacementJwt = await refreshRejectedJwt(jwt)
    if (!replacementJwt || replacementJwt === jwt) return response
    const replayHeaders = new Headers(mergedHeaders)
    replayHeaders.set('Authorization', `Bearer ${replacementJwt}`)
    return failoverFetch(replayInput, { ...init, headers: replayHeaders })
}

/** The shared database client. `accessToken` must give the live socket the session JWT; left
 *  unset, the socket would use the anon key and every live update would be refused. */
const Database = createClient(databaseUrl, databaseKey, {
    accessToken: async () => (await ensureFreshJwt()) || databaseKey,
    global: { fetch: sessionJwtFetch },
    realtime: {
        params: {
            eventsPerSecond: 10
        },
        ...(FailoverWebSocket ? { transport: FailoverWebSocket } : {})
    }
})

let channelSequence = 0

// Failed joins in a row before an interruption is reported (about 40 seconds of retries).
const REALTIME_FAILURES_BEFORE_REPORT = 4

// Failed joins in a row before the channel counts as lost, not interrupted (over two minutes of
// retries).
const REALTIME_FAILURES_BEFORE_ERROR = 12

/** False only when the browser is sure it is offline. Failures while offline are never reported
 *  as a lost channel. */
const isBrowserOnline = () => typeof navigator === 'undefined' || navigator.onLine !== false

/** Opens a live channel with a unique topic. Two subscribers on the same topic would clash and the
 *  second would fail with `CHANNEL_ERROR`. */
const createRealtimeChannel = (name) => {
    channelSequence += 1
    return Database.channel(`${name}-${channelSequence}`)
}

/** Subscribes `channel`; a refused join gets a new JWT. `onFailure` reports with `recovering` true,
 *  then false once lost; `onResubscribe` runs on rejoin so the caller can reload missed changes. */
const subscribeRealtimeChannel = (channel, onFailure, onResubscribe) => {
    let consecutiveFailures = 0
    let reportedOutage = false
    let reportedFailure = false
    return channel.subscribe((status, error) => {
        if (status === 'SUBSCRIBED') {
            const missedUpdates = consecutiveFailures > 0
            consecutiveFailures = 0
            reportedOutage = false
            reportedFailure = false
            if (missedUpdates) onResubscribe?.()
            return
        }
        if (status !== 'CHANNEL_ERROR' && status !== 'TIMED_OUT') return
        consecutiveFailures += 1
        refreshRejectedJwt(getSessionJwt())
        const reason = error?.message || status
        if (!reportedOutage && consecutiveFailures >= REALTIME_FAILURES_BEFORE_REPORT) {
            reportedOutage = true
            onFailure?.(reason, { recovering: true })
        }
        // Report the loss on the first failure past the limit that happens while online.
        if (!reportedFailure && consecutiveFailures >= REALTIME_FAILURES_BEFORE_ERROR && isBrowserOnline()) {
            reportedFailure = true
            onFailure?.(reason, { recovering: false })
        }
    })
}

/** Puts the current JWT (or the anon key when signed out) on the live socket right away.
 *  SessionService calls it on every JWT change. */
const applyRealtimeAuth = (jwt) => {
    Promise.resolve(Database.realtime.setAuth(jwt || databaseKey)).catch(() => {})
}
registerRealtimeAuthApplier(applyRealtimeAuth)

export default Database
/** Prefer named import: `import { Database } from './DatabaseService'` */
export { Database }
/** Opens a realtime channel whose topic no other subscriber can collide with. */
export { createRealtimeChannel }
/** See `subscribeRealtimeChannel` above. */
export { subscribeRealtimeChannel }
/** The only tables `DatabaseService` methods may name, since the table name goes into the query.
 *  `Database.from(...)` is guarded by RLS instead. */
const ALLOWED_TABLES = new Set([
    'users',
    'users_preferences',
    'users_presence',
    'users_sessions',
    'mixers',
    'operators',
    'tractors',
    'trailers',
    'equipment',
    'pickup_trucks',
    'plants',
    'regions',
    'mixer_comments',
    'mixer_history',
    'mixer_images',
    'tractor_comments',
    'tractor_history',
    'trailer_comments',
    'equipment_comments',
    'equipment_history',
    'operator_history',
    'pickup_truck_comments',
    'roles',
    'notifications',
    'notification_reads',
    'client_errors',
    'messages',
    'messages_decrypted',
    'users_pinned_conversations'
])
/** Lowercases a table name, keeps only `[a-z0-9_]`, and returns it if it is on the list, else null. */
const sanitizeTableName = (tableName) => {
    if (!tableName || typeof tableName !== 'string') return null
    const cleaned = tableName.toLowerCase().replace(/[^a-z0-9_]/g, '')
    return ALLOWED_TABLES.has(cleaned) ? cleaned : null
}
/** Table checks and whole-table reads through the database-service edge function. Each checks the
 *  table name against the list first. */
export class DatabaseService {
    /** Checks whether an allowlisted table exists. False on any request failure. */
    static async tableExists(tableName) {
        const sanitized = sanitizeTableName(tableName)
        if (!sanitized) throw new Error('Invalid or disallowed table name')
        const { res, json } = await APIUtility.post('/database-service/table-exists', { tableName: sanitized })
        if (!res.ok) return false
        return json?.exists === true
    }
    /** Fetches every row of an allowlisted table. Empty array on request failure. */
    static async getAllRecords(tableName) {
        const sanitized = sanitizeTableName(tableName)
        if (!sanitized) throw new Error('Invalid or disallowed table name')
        const { res, json } = await APIUtility.post('/database-service/get-all-records', { tableName: sanitized })
        if (!res.ok) return []
        return json?.data ?? []
    }
}
