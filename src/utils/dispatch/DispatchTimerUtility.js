/** How long a truck may sit in the yard before it reads as over. */
export const YARD_LIMIT_MS = 20 * 60 * 1000
/** A feed that has not posted for this long reads as stopped. */
export const FEED_STALE_MS = 90 * 1000
/** Under this much time left a truck reads as close to its limit. */
const WARNING_MS = 5 * 60 * 1000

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

/** Milliseconds left on a truck's clock; negative once it is over. Null when it has not started. */
export function remainingMs(timerStartedAt, now) {
    if (!timerStartedAt) return null
    return YARD_LIMIT_MS - (now - new Date(timerStartedAt).getTime())
}

/** "14:05" left, or "+3:12" over. */
export function formatRemaining(ms) {
    const over = ms < 0
    const total = Math.floor(Math.abs(ms) / 1000)
    const minutes = Math.floor(total / 60)
    const seconds = String(total % 60).padStart(2, '0')
    return `${over ? '+' : ''}${minutes}:${seconds}`
}

/** 'over', 'warning', 'running' or 'parked'. */
export function timerState(ms) {
    if (ms === null) return 'parked'
    if (ms < 0) return 'over'
    if (ms <= WARNING_MS) return 'warning'
    return 'running'
}

/** Over first (longest over on top), then least time left, then trucks whose clock has not started. */
export function compareTrucks(a, b, now) {
    const ra = remainingMs(a.timer_started_at, now)
    const rb = remainingMs(b.timer_started_at, now)
    if (ra === null && rb === null) return String(a.truck_name).localeCompare(String(b.truck_name))
    if (ra === null) return 1
    if (rb === null) return -1
    return ra - rb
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
