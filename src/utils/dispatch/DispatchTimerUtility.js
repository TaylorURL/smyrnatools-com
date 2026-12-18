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

/** Midnight plant time at the start of the day `daysBack` days before `now`. */
export function dispatchDayStart(now, daysBack = 0) {
    const date = new Date(now)
    const sinceMidnight = centralClock(date).minutes * 60000 + date.getSeconds() * 1000 + date.getMilliseconds()
    return new Date(date.getTime() - sinceMidnight - daysBack * 86400000)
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
    if (!feed?.last_push_at || now - new Date(feed.last_push_at).getTime() > FEED_STALE_MS) return 'stopped'
    if (feed.status === 'signed_out' || feed.status === 'error') return feed.status
    return 'live'
}

/** A truck Samsara has not heard from this long has no signal. */
export const NO_SIGNAL_MS = 10 * 60 * 1000

/** True while Samsara has heard from the truck within the last 10 minutes. */
export function hasSignal(truck, now) {
    return !!truck.location_at && now - new Date(truck.location_at).getTime() < NO_SIGNAL_MS
}

/** True while a yard truck is waiting on its clock: clock started, engine reading on, and Samsara
 *  still hearing from it. A truck that is off or silent is parked. */
export function isOnYardClock(truck, now) {
    return !!truck.timer_started_at && truck.engine_on && hasSignal(truck, now)
}

/** Where a truck is in its plant's rotation right now: `loading` running in the yard, `road` running
 *  between the yard and a job, `site` on a job site. Null for a truck that is shut off or parked in
 *  a yard, at a shop, or not heard from, so a driver who swaps trucks counts once. */
export function rotationStage(truck, now) {
    if (!isSameDispatchDay(truck.updated_at, now) || !hasSignal(truck, now)) return null
    if (String(truck.place_name || '').startsWith('SHOP_')) return null
    if (truck.in_yard) return truck.engine_on ? 'loading' : null
    if (truck.site_since) return isEngineOff(truck, now) ? null : 'site'
    return truck.engine_on ? 'road' : null
}

const REPLACED_BEFORE_MS = 5 * 60 * 1000
const REPLACED_WITHIN_MS = 30 * 60 * 1000

/** True when, around the time a truck shut off in its yard, another truck parked in that same yard
 *  started up: from 5 minutes before the shut-off to 30 minutes after, the driver changing trucks. */
export function isReplaced(truck, startUps) {
    const off = new Date(truck.shut_off_at).getTime()
    return startUps.some((s) => {
        if (s.samsara_id === truck.samsara_id || s.plant_code !== truck.plant_code) return false
        const at = new Date(s.started_at).getTime()
        return at >= off - REPLACED_BEFORE_MS && at <= off + REPLACED_WITHIN_MS
    })
}

/** True once a truck's engine has read off without a break for 15 minutes. */
export function isEngineOff(truck, now) {
    if (truck.engine_on || !truck.engine_off_since) return false
    return now - new Date(truck.engine_off_since).getTime() >= ENGINE_OFF_MS
}

/** The AUJS load schedule counts as current while its last push is this recent. */
export const AUJS_STALE_MS = 3 * 60 * 1000

/** `live` while the dispatch desk keeps sending the AUJS load schedule, otherwise why not. */
export function aujsState(feed, now) {
    if (!isDispatchOpen(new Date(now))) return 'closed'
    if (!feed?.aujs_pushed_at || now - new Date(feed.aujs_pushed_at).getTime() > AUJS_STALE_MS) return 'stopped'
    if (feed.aujs_status === 'signed_out' || feed.aujs_status === 'error') return feed.aujs_status
    return 'live'
}

/** Order statuses in AUJS that still have loads to send: S To Be Shipped and P Shipping. */
const OPEN_LOAD_STATUSES = ['S', 'P']

/** Plants with nothing left to load today: AUJS is live and has none of their loads to ship. */
export function isPlantComplete(feed, now, plantCode) {
    if (aujsState(feed, now) !== 'live') return false
    const counts = feed.aujs_plants?.[plantCode] || {}
    return !OPEN_LOAD_STATUSES.some((status) => counts[status] > 0)
}

/** Yards each plant still has to load today: every AUJS load not yet ticketed. By plant code; NaN for
 *  a plant with a load of unknown size. */
export function yardsLeftByPlant(feed, now) {
    const byPlant = new Map()
    if (aujsState(feed, now) !== 'live') return byPlant
    for (const load of feed.aujs_loads || []) {
        if (load.load != null && load.load <= load.ticketed) continue
        // A load AUJS sent without its size leaves the plant's total unknown.
        const yards = load.quantity == null ? NaN : Number(load.quantity) || 0
        byPlant.set(load.plant, (byPlant.get(load.plant) || 0) + yards)
    }
    return byPlant
}

/** Loads that have missed the time their truck had to leave the plant, the way AUJS works it out:
 *  time on the job less batch, yard wash and travel. A first load is late with the first truck, a
 *  later one late on spacing. By plant code, most late first. */
export function lateLoadsByPlant(feed, now) {
    const byPlant = new Map()
    if (aujsState(feed, now) !== 'live') return byPlant
    for (const load of feed.aujs_loads || []) {
        const minutesLeft = Math.ceil((new Date(load.leaveBy).getTime() - now) / 60000)
        if (!(minutesLeft < 0)) continue
        const late = {
            customer: load.customer,
            kind: load.ticketed > 0 ? 'spacing' : 'first',
            load: load.load,
            minutesLate: -minutesLeft,
            order: load.order
        }
        const list = byPlant.get(load.plant) || []
        list.push(late)
        byPlant.set(load.plant, list)
    }
    for (const list of byPlant.values()) list.sort((a, b) => b.minutesLate - a.minutesLate)
    return byPlant
}
