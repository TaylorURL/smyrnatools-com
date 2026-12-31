/** How long a truck may sit in the yard before its clock turns red. */
export const YARD_LIMIT_MS = 20 * 60 * 1000

const TIME_ZONE = 'America/Chicago'

function centralClock(date) {
    const parts = new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        hourCycle: 'h23',
        minute: '2-digit',
        timeZone: TIME_ZONE
    }).formatToParts(date)
    const get = (type) => parts.find((p) => p.type === type)?.value ?? ''
    return { minutes: Number(get('hour')) * 60 + Number(get('minute')) }
}

/** Midnight plant time at the start of an ISO day. 6 AM UTC is midnight or 1 AM there, so a clock change later that
 *  day never moves it. */
export function centralDayStart(day) {
    const date = new Date(`${day}T06:00:00Z`)
    return new Date(date.getTime() - centralClock(date).minutes * 60000)
}

/** Every day, 6 AM to 5 PM plant time. */
export function isDispatchOpen(date = new Date()) {
    const { minutes } = centralClock(date)
    return minutes >= 360 && minutes < 1020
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

/** 'over', 'running' or 'parked'. */
export function timerState(ms) {
    if (ms === null) return 'parked'
    if (ms >= YARD_LIMIT_MS) return 'over'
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

/** A truck Samsara has not heard from this long has no signal. */
export const NO_SIGNAL_MS = 10 * 60 * 1000

/** True while Samsara has heard from the truck within the last 10 minutes. */
export function hasSignal(truck, now) {
    return !!truck.location_at && now - new Date(truck.location_at).getTime() < NO_SIGNAL_MS
}

/** True while a yard truck is waiting on its clock: clock started, engine reading on, and Samsara
 *  still hearing from it. A truck that is off or silent is parked. */
export function isOnYardClock(truck, now) {
    return !!truck.timer_started_at && truck.engine_on && isTruckActive(truck, now)
}

/** A ticket may be written this long before its truck rolls in and still be for the load it came for. */
const TICKET_LEAD_MS = 15 * 60 * 1000

/** A truck's number without its prefix, or the leading 9 some West Texas units carry (VUL95478 is 5478). */
function truckNumber(name) {
    const digits = String(name || '').replace(/\D/g, '')
    return digits.length === 5 && digits.startsWith('9') ? digits.slice(1) : digits
}

/** When each truck last got an AUJS ticket and last finished loading, `{ ticketed, loaded }` in
 *  milliseconds by truck number. Null when AUJS is not sending or its tickets came without their trucks. */
export function lastTickets(feed, now) {
    if (aujsState(feed, now) !== 'live') return null
    const ticketed = new Map()
    for (const { trucks } of Object.values(feed.aujs_plants || {})) {
        for (const [name, iso] of Object.entries(trucks || {})) {
            const number = truckNumber(name)
            const at = new Date(iso).getTime()
            if (!(ticketed.get(number) >= at)) ticketed.set(number, at)
        }
    }
    if (!ticketed.size) return null
    const loaded = new Map(
        Object.entries(feed.aujs_loaded || {}).map(([name, iso]) => [truckNumber(name), new Date(iso).getTime()])
    )
    return { loaded, ticketed }
}

/** `loading` once a yard truck has a ticket for this stay, `slumping` once that load has its loaded time,
 *  `idle` until it is ticketed. An earlier load does not count. `yard` when the tickets are not known. */
function yardStage(truck, tickets) {
    if (!tickets || !truck.yard_since) return 'yard'
    const since = new Date(truck.yard_since).getTime() - TICKET_LEAD_MS
    const number = truckNumber(truck.truck_name)
    const ticketed = tickets.ticketed.get(number)
    const loaded = tickets.loaded.get(number)
    if (loaded >= since && !(ticketed > loaded)) return 'slumping'
    return ticketed >= since ? 'loading' : 'idle'
}

/** Each rotation stage and its label, in the order a truck goes through them. No-break spaces keep a
 *  count and its words on one line. */
export const STAGES = [
    ['idle', 'Idle'],
    ['ticketed', 'Pre-Ticketed'],
    ['loading', 'Loading'],
    ['slumping', 'Slumping'],
    ['yard', 'In\u00a0Yard'],
    ['toJob', 'To\u00a0Job'],
    ['site', 'On\u00a0Site'],
    ['toPlant', 'To\u00a0Plant'],
    ['transit', 'Internal\u00a0Transit']
]
export const STAGE_LABELS = Object.fromEntries(STAGES)

/** A truck standing away from the yards for less than this is at a light, not on a job site. */
const SITE_STOP_MS = 2 * 60 * 1000

/** The stage for each way the feed says a truck on the road is headed. */
const ROAD_STAGES = { to_job: 'toJob', to_plant: 'toPlant' }

/** Whether a truck is stopped away from the yards for longer than a light. One that shut off has stopped. */
function isStopped(truck, now) {
    if (!truck.site_since) return false
    return !truck.engine_on || now - new Date(truck.site_since).getTime() >= SITE_STOP_MS
}

/** Where a truck is in its plant's rotation right now: `idle`, `loading`, `slumping` or `yard` running in the
 *  yard, `toJob` or `toPlant` running on the road, `site` on a job site.
 *  Null for a truck that is shut off or parked in a yard, at a shop, or not heard from, so a driver who swaps
 *  trucks counts once. */
export function rotationStage(truck, tickets, now) {
    if (!isTruckActive(truck, now)) return null
    if (truck.in_yard) return truck.engine_on ? yardStage(truck, tickets) : null
    if (isStopped(truck, now)) return 'site'
    return truck.engine_on ? ROAD_STAGES[truck.road_leg] || 'toJob' : null
}

/** True for a truck driving with no load after leaving its yard without one. It is out of that plant's rotation,
 *  so the feed does not call it active. */
export function isInternalTransit(truck, now) {
    if (truck.road_leg !== 'empty' || truck.in_yard || !truck.engine_on || isStopped(truck, now)) return false
    return isSameDispatchDay(truck.updated_at, now) && hasSignal(truck, now)
}

/** When a truck became `loading`: when its ticket was written, or when it got to the yard if that was later. */
function loadingSince(truck, tickets) {
    const ticketed = tickets.ticketed.get(truckNumber(truck.truck_name))
    return Math.max(ticketed, new Date(truck.yard_since).getTime())
}

/** One plant's trucks, `[{ stage, truck }]`, with only the first of its `loading` trucks still loading and the
 *  ones ticketed behind it `ticketed`. The next moves up once the first has its loaded time or leaves. */
export function queueLoading(trucks, tickets) {
    const [first] = trucks
        .filter(({ stage }) => stage === 'loading')
        .map(({ truck }) => ({ name: String(truck.truck_name), since: loadingSince(truck, tickets), truck }))
        .sort((a, b) => a.since - b.since || a.name.localeCompare(b.name))
    return trucks.map((entry) =>
        entry.stage === 'loading' && entry.truck !== first.truck ? { ...entry, stage: 'ticketed' } : entry
    )
}

/** How a plant's row flashes for the trucks `idle` among its `[{ stage, truck }]`: `red` when it is behind and one
 *  is past the yard limit, `yellow` when only one of those is so, null when neither is or no truck is idle. */
export function idleFlash(trucks, behind, now) {
    const idle = trucks.filter(({ stage }) => stage === 'idle')
    if (!idle.length) return null
    const over = idle.some(({ truck }) => timerState(elapsedMs(truck.timer_started_at, now)) === 'over')
    if (over && behind) return 'red'
    return over || behind ? 'yellow' : null
}

/** Whether a truck counts anywhere on the Dispatch page: the feed's own answer (`active`: heard from
 *  by Samsara in the last 10 minutes, engine not off for 15 minutes or more, not at a plant's shop),
 *  while that answer is from today and Samsara is still hearing from the truck. Every group and count
 *  reads from this; a truck that fails it shows only as parked. */
export function isTruckActive(truck, now) {
    return !!truck?.active && isSameDispatchDay(truck.updated_at, now) && hasSignal(truck, now)
}

/** A truck held on one job site this long is delayed. */
const JOB_SITE_LIMIT_MS = 60 * 60 * 1000

/** The plant whose job a truck is on, by today's AUJS tickets: the last one written before it got to the site,
 *  or, when all were written later, its last, as long as it has been in a yard today. Null for a truck that was
 *  not loaded today. */
function jobPlant(truck, feed, now) {
    const number = truckNumber(truck.truck_name)
    const arrived = new Date(truck.site_since).getTime()
    const tickets = []
    for (const [code, { jobs, trucks }] of Object.entries(feed?.aujs_plants || {})) {
        for (const [name, iso] of Object.entries(trucks || {})) {
            if (truckNumber(name) !== number || !isSameDispatchDay(iso, now)) continue
            tickets.push({ at: new Date(iso).getTime(), plant: jobs?.[name] || code })
        }
    }
    tickets.sort((a, b) => b.at - a.at)
    return (tickets.find(({ at }) => at <= arrived) || (truck.last_plant_code && tickets[0]))?.plant || null
}

/** Trucks held on a job site past the limit, longest first, by the plant that has the job. A truck AUJS did not
 *  load today is on no job, so it is under no plant. */
export function delayedByPlant(trucks, feed, now) {
    const byPlant = new Map()
    for (const truck of trucks) {
        if (truck.in_yard || !truck.site_since || !isSameDispatchDay(truck.site_since, now)) continue
        if (now - new Date(truck.site_since).getTime() < JOB_SITE_LIMIT_MS || !isTruckActive(truck, now)) continue
        const plant = jobPlant(truck, feed, now)
        if (plant) byPlant.set(plant, [...(byPlant.get(plant) || []), truck])
    }
    for (const list of byPlant.values()) list.sort((a, b) => new Date(a.site_since) - new Date(b.site_since))
    return byPlant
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

/** Each plant's yards ordered in AUJS today, `{ total, remaining }` by plant code: shipped plus still
 *  to load. A plant with no orders is not in it. Null when AUJS has not sent today's orders, or has
 *  stopped sending them while the plants are open. */
export function yardsByPlant(feed, now) {
    if (!feed?.aujs_pushed_at || !isSameDispatchDay(feed.aujs_pushed_at, now)) return null
    if (!['live', 'closed'].includes(aujsState(feed, now))) return null
    return Object.keys(feed.aujs_yards || {}).length ? feed.aujs_yards : null
}

/** Whether a plant is done for the day: none of its trucks are running and it has no yards left to load.
 *  False while today's orders are not known, so a plant never reads as done only because AUJS went quiet. */
export function isShutDownForDay(feed, plantCode, running, now) {
    const yards = yardsByPlant(feed, now)
    if (running || !yards || !isSameDispatchDay(feed.aujs_yards_at, now)) return false
    return !(yards[plantCode]?.remaining > 0)
}

/** An hourly rate needs at least this long between a plant's first load and its last. */
const LOADING_RATE_MIN_MS = 30 * 60 * 1000

/** What a plant has loaded today by its AUJS tickets, `{ yards, loads, first, last }`, with `yardsPerHour`
 *  and `loadsPerHour` from its first load to its last. The rates are null until those are half an hour
 *  apart. Null when it has loaded nothing today. */
export function loadingRate(feed, plantCode, now) {
    const loaded = feed?.aujs_plants?.[plantCode]
    if (!loaded?.last || !isSameDispatchDay(loaded.last, now)) return null
    const ms = new Date(loaded.last) - new Date(loaded.first)
    const perHour = (n) => (ms >= LOADING_RATE_MIN_MS ? (n * 3600000) / ms : null)
    return { ...loaded, loadsPerHour: perHour(loaded.loads), yardsPerHour: perHour(loaded.yards) }
}

/** A share of fewer loads than this swings too far to mean anything. */
const LEAST_SCORED_LOADS = 5
/** With more than this share of a plant's loads missing times, the rate leans to 100%. */
const MOST_MISSING = 0.2

/** A batching metric's counts as a whole percent of the loads that could be told. Null when too few could. */
export function batchingScore(count) {
    const loads = (count?.yes || 0) + (count?.no || 0)
    if (loads < LEAST_SCORED_LOADS || !(count.missing <= count.loads * MOST_MISSING)) return null
    return { loads, percent: Math.round((count.yes / loads) * 100), yes: count.yes }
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
