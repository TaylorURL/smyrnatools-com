// @ts-ignore
import {
    LATE_FINISH_MS,
    LEAST_LOADING_MS,
    LOADING_SPOTS,
    LONGEST_LOAD_MS,
    OTHER_SIDE,
    SPOT_GAP_MS,
    UNDER_PLANT_M
} from '../../constants/dispatch/LoadingSpotConstants.ts'
// @ts-ignore
import type {
    LoadingSpot,
    PlantBatching,
    RateCount,
    SpotStay,
    TicketedLoad
} from '../../models/dispatch/DispatchBatching.ts'
// @ts-ignore
import type { SnapshotVehicle } from '../../models/dispatch/DispatchYard.ts'
// @ts-ignore
import { isOperatingHours, isoOrNull, localClock, sameLocalDay } from './DispatchClockUtility.ts'
// @ts-ignore
import { isTestOrder, testOrderIds } from './DispatchOrderUtility.ts'
// @ts-ignore
import { truckNumber } from './DispatchPlantUtility.ts'

const METRES_PER_DEGREE = 111_320
const MINUTE_MS = 60_000
/** AUJS writes the side that loaded a ticket first: "14004 - BAYTOWN", or "14008B" at Conroe. */
const SIDE_PATTERN = /^((\d{5})[A-Z]?)(?![A-Z\d])/i

const minuteOf = (iso: string) => Math.floor(Date.parse(iso) / MINUTE_MS) * MINUTE_MS

function metresApart(spot: LoadingSpot, latitude: number, longitude: number): number {
    const north = (latitude - spot.latitude) * METRES_PER_DEGREE
    const east = (longitude - spot.longitude) * METRES_PER_DEGREE * Math.cos((spot.latitude * Math.PI) / 180)
    return Math.hypot(north, east)
}

function spotOfSide(side: string): string | undefined {
    return LOADING_SPOTS.find((s) => s.codes.includes(side))?.codes[0]
}

/** The loading spot a truck is standing on, by its first AUJS code, or null. */
export function spotUnder(vehicle: SnapshotVehicle): string | null {
    const { latitude, longitude } = vehicle
    if (latitude === null || longitude === null) return null
    const spot = LOADING_SPOTS.find((s) => metresApart(s, latitude, longitude) <= UNDER_PLANT_M)
    return spot?.codes[0] ?? null
}

/** The stays under a plant that one snapshot starts or carries on. `recent` holds the stays last seen within
 *  SPOT_GAP_MS, and `followed` the Samsara ids of the trucks the feed was following until now. */
export function spotStayChanges(
    vehicles: SnapshotVehicle[],
    recent: SpotStay[],
    followed: Set<string>,
    now: Date
): SpotStay[] {
    const changes = new Map<string, SpotStay>()
    for (const vehicle of vehicles) {
        const spot = spotUnder(vehicle)
        const truck = truckNumber(vehicle.name)
        if (!spot || !truck) continue
        const open = recent.find(
            (s) => s.truck === truck && s.spot === spot && now.getTime() - Date.parse(s.last_at) <= SPOT_GAP_MS
        )
        if (open) {
            changes.set(truck, { ...open, last_at: now.toISOString() })
            continue
        }
        const readAt = vehicle.locationTime ? Math.min(vehicle.locationTime, now.getTime()) : now.getTime()
        changes.set(truck, {
            arrival_seen: followed.has(vehicle.id),
            last_at: now.toISOString(),
            spot,
            started_at: new Date(readAt).toISOString(),
            truck
        })
    }
    return [...changes.values()]
}

/** The tickets one AUJS reading names: each truck's last on each order at each side of a plant. */
export function ticketedLoads(body: any, plantBySamsaraCode: Map<string, string>, now: Date): TicketedLoad[] {
    const testOrders = testOrderIds(body)
    const loads: TicketedLoad[] = []
    for (const t of body.tickets ?? []) {
        const [, side, code] = String(t?.plant ?? '').match(SIDE_PATTERN) ?? []
        const plantCode = code && plantBySamsaraCode.get(code)
        if (!plantCode || isTestOrder(t) || testOrders.has(String(t.orderId))) continue
        for (const [name, value] of Object.entries(t.trucks ?? {})) {
            const truck = truckNumber(name)
            const at = isoOrNull(value)
            if (!truck || !at || !sameLocalDay(at, now)) continue
            loads.push({
                finished_at: null,
                plant_code: plantCode,
                ship_date: localClock(now).day,
                side: side.toUpperCase(),
                // AUJS gives a new ticket's seconds at first and drops them minutes later
                ticketed_at: new Date(minuteOf(at)).toISOString(),
                truck
            })
        }
    }
    return loads
}

/** By the minute, as a ticket's time may be saved with and without its seconds. */
const loadKey = (load: TicketedLoad) => `${load.truck}|${minuteOf(load.ticketed_at)}`

/** The day's loads with a new reading's tickets and finish times added, and which of them are new or changed.
 *  A finish time goes to the truck's last ticket before it. The earliest one stands: after the feed restarts,
 *  AUJS can give the time a truck left for the job instead. */
export function mergeLoads(
    saved: TicketedLoad[],
    ticketed: TicketedLoad[],
    finishedByTruck: Record<string, string>
): { changed: TicketedLoad[]; loads: TicketedLoad[] } {
    const loads = new Map<string, TicketedLoad>()
    for (const load of saved) {
        const same = loads.get(loadKey(load))
        const earlier = load.finished_at && !(same?.finished_at && same.finished_at <= load.finished_at)
        if (!same || earlier) loads.set(loadKey(load), load)
    }
    const changed = new Map<string, TicketedLoad>()
    const put = (load: TicketedLoad) => {
        loads.set(loadKey(load), load)
        changed.set(loadKey(load), load)
    }
    for (const load of ticketed) if (!loads.has(loadKey(load))) put(load)
    for (const [name, iso] of Object.entries(finishedByTruck)) {
        const truck = truckNumber(name)
        const finished = Date.parse(iso)
        const [load] = [...loads.values()]
            .filter((l) => l.truck === truck && Date.parse(l.ticketed_at) <= finished)
            .sort((a, b) => Date.parse(b.ticketed_at) - Date.parse(a.ticketed_at))
        if (!load || finished - Date.parse(load.ticketed_at) > LONGEST_LOAD_MS) continue
        if (load.finished_at && Date.parse(load.finished_at) <= finished) continue
        put({ ...load, finished_at: iso })
    }
    return { changed: [...changed.values()], loads: [...loads.values()] }
}

type Answer = 'yes' | 'no' | null

/** Whether one finished load was pre-loaded (ticketed before its truck pulled under the plant) and fast batched
 *  (ticketed before the truck ahead finished loading), null when it can't be told. `stays` are its truck's under
 *  its side of the plant and `previousFinish` is when the load before it on that side finished: null when there
 *  was none, and undefined when AUJS gave no finish time for a load that was ahead of it. `seen` is whether its
 *  truck's time under the plant is known, so whether the load could have come out as not pre-loaded. */
export function batchingOf(
    load: TicketedLoad,
    previousFinish: string | null | undefined,
    stays: SpotStay[]
): { fastBatched: Answer; preLoaded: Answer; seen: boolean } {
    const ticketed = minuteOf(load.ticketed_at)
    const finished = Date.parse(load.finished_at!)
    const underAtTicket = stays.some((s) => Date.parse(s.started_at) < ticketed && Date.parse(s.last_at) >= ticketed)
    if (underAtTicket) return { fastBatched: 'no', preLoaded: 'no', seen: true }
    const latestFirst = [...stays].sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))
    const pulledIn =
        latestFirst.find(
            (s) =>
                Date.parse(s.started_at) <= finished - LEAST_LOADING_MS &&
                Date.parse(s.last_at) >= finished - LATE_FINISH_MS
        ) ??
        // AUJS can finish a load long after the truck drove off
        latestFirst.find(
            (s) =>
                Date.parse(s.last_at) > ticketed &&
                Date.parse(s.last_at) < finished &&
                Date.parse(s.last_at) - Date.parse(s.started_at) >= LEAST_LOADING_MS
        )
    const seen = !!pulledIn?.arrival_seen
    if (previousFinish && minuteOf(previousFinish) > ticketed) return { fastBatched: 'yes', preLoaded: 'yes', seen }
    const fastBatched = previousFinish === undefined ? null : 'no'
    if (!pulledIn) return { fastBatched, preLoaded: null, seen }
    // Ticketed and pulled in too close together to tell which came first counts as pre-loaded
    const start = Date.parse(pulledIn.started_at)
    if (start < ticketed) return { fastBatched: 'no', preLoaded: 'no', seen: true }
    return { fastBatched, preLoaded: seen ? 'yes' : null, seen }
}

/** When the load before this one on its side finished, as `batchingOf` takes it. `last` is the last finish known
 *  there; a load ticketed after that and ahead of this one, still without a finish time, may have come between. */
function finishBefore(load: TicketedLoad, last: string | undefined, loads: TicketedLoad[]): string | null | undefined {
    const between = loads.some(
        (l) =>
            l.side === load.side &&
            !l.finished_at &&
            Date.parse(l.ticketed_at) < Date.parse(load.ticketed_at) &&
            (!last || Date.parse(l.ticketed_at) > Date.parse(last))
    )
    return between ? undefined : (last ?? null)
}

/** The stays that may be this load's: its truck's at its own side or, when it has none there around this load, at
 *  the other side of Baytown. */
function staysFor(load: TicketedLoad, stays: SpotStay[]): SpotStay[] {
    const at = (side: string) => {
        const spot = spotOfSide(side)
        return stays.filter((s) => s.truck === load.truck && s.spot === spot)
    }
    const own = at(load.side)
    const aroundLoad = own.some(
        (s) =>
            Date.parse(s.last_at) >= Date.parse(load.ticketed_at) &&
            Date.parse(s.started_at) <= Date.parse(load.finished_at!)
    )
    const other = OTHER_SIDE[load.side]
    return aroundLoad || !other ? own : at(other)
}

/** A truck that rolls up right behind the one loading reads as under the plant too, so it pulled in when that one
 *  left, if that was before its own load finished. The two sides of Conroe share a spot, so a truck ticketed at the
 *  other side is not ahead of it. */
function behindTruckAhead(stay: SpotStay, load: TicketedLoad, stays: SpotStay[], loads: TicketedLoad[]): SpotStay {
    const start = Date.parse(stay.started_at)
    const left = stays
        .filter(
            (s) =>
                s.truck !== stay.truck &&
                s.spot === stay.spot &&
                Date.parse(s.started_at) < start &&
                Date.parse(s.last_at) > start &&
                (sideOfStay(s, loads) ?? load.side) === load.side
        )
        .map((s) => Date.parse(s.last_at))
    const pulledIn = Math.max(...left)
    if (!left.length || pulledIn >= Date.parse(load.finished_at!) || pulledIn >= Date.parse(stay.last_at)) return stay
    return { ...stay, arrival_seen: true, started_at: new Date(pulledIn).toISOString() }
}

/** The side a truck was ticketed at when it stood under a plant: that of its last ticket before it left. */
function sideOfStay(stay: SpotStay, loads: TicketedLoad[]): string | undefined {
    return loads
        .filter((l) => l.truck === stay.truck && Date.parse(l.ticketed_at) <= Date.parse(stay.last_at))
        .sort((a, b) => Date.parse(b.ticketed_at) - Date.parse(a.ticketed_at))[0]?.side
}

/** Each plant's pre-loaded and fast batched loads today. The two sides of a double-sided plant load on their
 *  own, so each load is judged against its own side, then both count as one plant. A yes can be told from less
 *  than a no can, so a rate built on loads with times missing leans to 100%: `missing` counts those loads. */
export function batchingByPlant(loads: TicketedLoad[], stays: SpotStay[]): Record<string, PlantBatching> {
    const plants: Record<string, PlantBatching> = {}
    const lastFinish = new Map<string, string>()
    const count = (rate: RateCount, answer: Answer, missing: boolean) => {
        rate.loads += 1
        if (missing) rate.missing += 1
        if (answer) rate[answer] += 1
    }
    const plantOf = (load: TicketedLoad) => {
        const plant = (plants[load.plant_code] ??= { fastBatched: noLoads(), preLoaded: null })
        if (spotOfSide(load.side)) plant.preLoaded ??= noLoads()
        return plant
    }
    const finished = loads
        .filter((load) => load.finished_at)
        .sort((a, b) => Date.parse(a.finished_at!) - Date.parse(b.finished_at!))
    for (const load of finished) {
        const own = staysFor(load, stays).map((stay) => behindTruckAhead(stay, load, stays, loads))
        const previous = finishBefore(load, lastFinish.get(load.side), loads)
        const { fastBatched, preLoaded, seen } = batchingOf(load, previous, own)
        lastFinish.set(load.side, load.finished_at!)
        const plant = plantOf(load)
        const noTimeAhead = aheadUnfinished(load, loads)
        count(plant.fastBatched, fastBatched, noTimeAhead)
        if (plant.preLoaded) count(plant.preLoaded, preLoaded, !seen)
    }
    for (const load of loads) {
        // AUJS sends nothing outside plant hours, so a load from before them is left out, not missing
        if (load.finished_at || !isOperatingHours(new Date(load.ticketed_at))) continue
        if (!finished.some((l) => l.side === load.side && isAfter(l, load))) continue
        const plant = plantOf(load)
        count(plant.fastBatched, null, true)
        if (plant.preLoaded) count(plant.preLoaded, null, true)
    }
    return plants
}

const noLoads = (): RateCount => ({ loads: 0, missing: 0, no: 0, yes: 0 })

const isAfter = (a: TicketedLoad, b: TicketedLoad) => Date.parse(a.ticketed_at) > Date.parse(b.ticketed_at)

/** Whether AUJS gave no finish time for the load ticketed just ahead of this one on its side. */
function aheadUnfinished(load: TicketedLoad, loads: TicketedLoad[]): boolean {
    const [ahead] = loads
        .filter((l) => l.side === load.side && isAfter(load, l))
        .sort((a, b) => Date.parse(b.ticketed_at) - Date.parse(a.ticketed_at))
    return !!ahead && !ahead.finished_at
}
