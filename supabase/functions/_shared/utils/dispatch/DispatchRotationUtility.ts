// @ts-ignore
import { NEW_TRIP_MS, OUTBOUND_MS, TICKET_READ_MS } from '../../constants/dispatch/DispatchYardConstants.ts'
// @ts-ignore
import type { PlantLoads } from '../../models/dispatch/DispatchSchedule.ts'
// @ts-ignore
import type { RoadLeg, YardRow, YardStay } from '../../models/dispatch/DispatchYard.ts'
// @ts-ignore
import { sameLocalDay } from './DispatchClockUtility.ts'
// @ts-ignore
import { truckNumber } from './DispatchPlantUtility.ts'

/** When each truck last got an AUJS ticket or finished loading today at any plant, by truck number. */
export function lastLoadTimes(
    plants: Record<string, PlantLoads> | null,
    loaded: Record<string, string> | null,
    now: Date
): Map<string, number> {
    const times = new Map<string, number>()
    for (const trucks of [...Object.values(plants ?? {}).map((plant) => plant.trucks), loaded]) {
        for (const [name, iso] of Object.entries(trucks ?? {})) {
            if (!sameLocalDay(iso, now)) continue
            const number = truckNumber(name)
            times.set(number, Math.max(times.get(number) ?? 0, Date.parse(iso)))
        }
    }
    return times
}

/** When a truck last left a yard, and when it left on the trip before that, from its yard stays today,
 *  newest first. A restart in the yard, or a short step over the edge of it, is part of the same time in. */
function departures(stays: YardStay[]): { last: number; before: number | null } | null {
    const [latest, ...earlier] = stays
    if (!latest?.ended_at) return null
    const last = Date.parse(latest.ended_at)
    let first = latest
    for (const stay of earlier) {
        const left = Date.parse(stay.ended_at ?? first.started_at)
        if (first.started_by !== 'engine_on' && Date.parse(first.started_at) - left >= NEW_TRIP_MS) {
            return { before: left, last }
        }
        first = stay
    }
    return { before: null, last }
}

/** True for a truck out of the yards that left the last one without a load: AUJS gave it no ticket after
 *  it left on the trip before, or none all day, so it is done there or on its way to another plant. A
 *  ticket counts however long before the truck arrives it was written. False until AUJS has been read
 *  since the truck left, and when its time in the yard is not known. */
export function leftWithoutLoad(
    truckName: string,
    stays: YardStay[],
    loadTimes: Map<string, number>,
    aujsReadAt: string | null,
    now: Date
): boolean {
    if (!loadTimes.size || !aujsReadAt || !sameLocalDay(aujsReadAt, now)) return false
    const left = departures(stays)
    if (!left || Date.parse(aujsReadAt) - left.last < TICKET_READ_MS) return false
    const ticketed = loadTimes.get(truckNumber(truckName))
    return !ticketed || (left.before !== null && ticketed <= left.before)
}

/** True when today's yard stays show a truck setting out on the trip its last ticket is for. A stay still open
 *  is one it left at this very reading. */
function sawLeave(row: YardRow, stays: YardStay[], loadTimes: Map<string, number>): boolean {
    if (!stays.length) return false
    const left = departures(stays)
    const ticketed = loadTimes.get(truckNumber(row.truck_name))
    return !left || !ticketed || left.last + NEW_TRIP_MS >= ticketed
}

/** Which way a truck out of the yards is headed, `empty` when it has no load. What its readings show stands. When
 *  nobody saw it leave, as after a night with no feed, its last ticket today tells at every reading: out to the
 *  job while that is recent, then back. With no ticket it is empty if it set out from a yard, or on its way in to
 *  one if it did not. Null until AUJS has been read today. */
export function settledLeg(
    row: YardRow,
    stays: YardStay[],
    loadTimes: Map<string, number>,
    aujsReadAt: string | null,
    now: Date
): RoadLeg | null {
    if (leftWithoutLoad(row.truck_name, stays, loadTimes, aujsReadAt, now)) return 'empty'
    if (row.road_leg === 'to_plant' || (row.road_leg && sawLeave(row, stays, loadTimes))) return row.road_leg
    if (!loadTimes.size || !aujsReadAt || !sameLocalDay(aujsReadAt, now)) return row.road_leg ?? null
    const ticketed = loadTimes.get(truckNumber(row.truck_name))
    if (!ticketed) return row.last_plant_code ? 'empty' : 'to_plant'
    return now.getTime() - ticketed < OUTBOUND_MS ? 'to_job' : 'to_plant'
}
