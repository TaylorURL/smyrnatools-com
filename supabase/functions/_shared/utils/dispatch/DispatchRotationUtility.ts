// @ts-ignore
import { NEW_TRIP_MS, TICKET_LEAD_MS, TICKET_READ_MS } from '../../constants/dispatch/DispatchYardConstants.ts'
// @ts-ignore
import type { PlantLoads } from '../../models/dispatch/DispatchSchedule.ts'
// @ts-ignore
import type { YardStay } from '../../models/dispatch/DispatchYard.ts'
// @ts-ignore
import { sameLocalDay } from './DispatchClockUtility.ts'
// @ts-ignore
import { digitsOf } from './DispatchPlantUtility.ts'

/** A truck's number without the leading 9 Samsara writes on some West Texas units (VUL95478 is 5478). */
function truckNumber(name: string): string {
    const digits = digitsOf(name)
    return digits.length === 5 && digits.startsWith('9') ? digits.slice(1) : digits
}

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

/** When a truck last came in from outside and when it last left, from its yard stays today, newest first.
 *  A restart in the yard, or a short step over the edge of it, is part of the same time in. */
function lastTimeIn(stays: YardStay[]): { arrived: number; left: number } | null {
    const [latest, ...earlier] = stays
    if (!latest?.ended_at) return null
    let first = latest
    for (const stay of earlier) {
        const away = Date.parse(first.started_at) - Date.parse(stay.ended_at ?? first.started_at)
        if (first.started_by !== 'engine_on' && away >= NEW_TRIP_MS) break
        first = stay
    }
    return { arrived: Date.parse(first.started_at), left: Date.parse(latest.ended_at) }
}

/** True for a truck out of the yards that left the last one without a load: AUJS gave it no ticket from
 *  when it came in, so it is done there or on its way to another plant. False until AUJS has been read
 *  since it left, and when its time in the yard is not known. */
export function leftWithoutLoad(
    truckName: string,
    stays: YardStay[],
    loadTimes: Map<string, number>,
    aujsReadAt: string | null,
    now: Date
): boolean {
    if (!loadTimes.size || !aujsReadAt || !sameLocalDay(aujsReadAt, now)) return false
    const timeIn = lastTimeIn(stays)
    if (!timeIn || Date.parse(aujsReadAt) - timeIn.left < TICKET_READ_MS) return false
    return (loadTimes.get(truckNumber(truckName)) ?? 0) < timeIn.arrived - TICKET_LEAD_MS
}
