/** How long a truck may sit in the yard before its clock turns red. */
export const YARD_LIMIT_MS = 20 * 60 * 1000
/** A feed that has not posted for this long reads as stopped. */
export const FEED_STALE_MS = 90 * 1000
/** An engine reads as off only once every reading for this long has said off. */
export const ENGINE_OFF_MS = 15 * 60 * 1000
/** From this long in the yard a clock reads as close to its limit. */
const WARNING_MS = 15 * 60 * 1000

const TIME_ZONE = 'America/Chicago'

function centralClock(date) {
    const parts = new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        hourCycle: 'h23',
        minute: '2-digit',
        timeZone: TIME_ZONE,
        weekday: 'short'
    }).formatToParts(date)
    const get = (type) => parts.find((p) => p.type === type)?.value ?? ''
    return {
        minutes: Number(get('hour')) * 60 + Number(get('minute')),
        weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
    }
}

/** Monday to Friday 7 AM to 5 PM and Saturday 7 AM to noon, plant time. */
export function isDispatchOpen(date = new Date()) {
    const { weekday, minutes } = centralClock(date)
    if (weekday >= 1 && weekday <= 5) return minutes >= 420 && minutes < 1020
    if (weekday === 6) return minutes >= 420 && minutes < 720
    return false
}

/** Milliseconds a truck has been in the yard on its clock. Null when the clock has not started. */
export function elapsedMs(timerStartedAt, now) {
    if (!timerStartedAt) return null
    return Math.max(0, now - new Date(timerStartedAt).getTime())
}

/** "7:05", or "1:02:05" past an hour. */
export function formatElapsed(ms) {
    const total = Math.floor(ms / 1000)
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const seconds = String(total % 60).padStart(2, '0')
    return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`
}

/** "12 min" or "1 h 5 min". */
export function formatDuration(ms) {
    const minutes = Math.max(0, Math.floor(ms / 60000))
    if (minutes < 60) return `${minutes} min`
    return `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}

/** 'over', 'warning', 'running' or 'parked'. */
export function timerState(ms) {
    if (ms === null) return 'parked'
    if (ms >= YARD_LIMIT_MS) return 'over'
    if (ms >= WARNING_MS) return 'warning'
    return 'running'
}

/** Longest in the yard first, then trucks whose clock has not started. */
export function compareTrucks(a, b, now) {
    const ea = elapsedMs(a.timer_started_at, now)
    const eb = elapsedMs(b.timer_started_at, now)
    if (ea === null && eb === null) return String(a.truck_name).localeCompare(String(b.truck_name))
    if (ea === null) return 1
    if (eb === null) return -1
    return eb - ea
}

/** True when `iso` falls on the same plant-time day as `now`. */
export function isSameDispatchDay(iso, now) {
    if (!iso) return false
    const day = (d) => new Date(d).toLocaleDateString('en-US', { timeZone: TIME_ZONE })
    return day(iso) === day(now)
}

export function formatClockTime(iso) {
    return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TIME_ZONE })
}

/** 'live', 'stopped', 'signed_out', 'error' or 'closed' for the feed row at `now`. */
export function feedState(feed, now) {
    if (!isDispatchOpen(new Date(now))) return 'closed'
    if (!feed?.last_push_at || now - new Date(feed.last_push_at).getTime() > FEED_STALE_MS) return 'stopped'
    if (feed.status === 'signed_out' || feed.status === 'error') return feed.status
    return 'live'
}

/** True once a truck's engine has read off without a break for 15 minutes. */
export function isEngineOff(truck, now) {
    if (truck.engine_on || !truck.engine_off_since) return false
    return now - new Date(truck.engine_off_since).getTime() >= ENGINE_OFF_MS
}
