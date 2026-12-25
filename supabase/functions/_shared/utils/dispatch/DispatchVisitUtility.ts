// @ts-ignore
import { NO_SIGNAL_MS, SHUT_OFF_MS } from '../../constants/dispatch/DispatchYardConstants.ts'
// @ts-ignore
import type { YardRow, YardVisit } from '../../models/dispatch/DispatchYard.ts'
// @ts-ignore
import { sameLocalDay } from './DispatchClockUtility.ts'

/** How one tick changes a mixer's yard stays: the stay on its clock now, closed once it has been
 *  shut off 15 minutes, and the stay it had before, closed when that clock went away. */
export function visitChanges(prev: YardRow | undefined, next: YardRow, now: Date, operating: boolean): YardVisit[] {
    const visits: YardVisit[] = []
    const base = (row: YardRow) => ({
        mixer_id: row.mixer_id,
        plant_code: row.plant_code as string,
        samsara_id: row.samsara_id,
        truck_name: row.truck_name
    })
    const nextStart = next.in_yard && next.plant_code ? next.timer_started_at : null
    const prevStart = prev?.in_yard && prev.plant_code ? prev.timer_started_at : null
    if (nextStart) {
        const offAt = next.shut_off_at || next.engine_off_since
        const shutOff =
            !next.engine_on &&
            !!next.engine_off_since &&
            now.getTime() - Date.parse(next.engine_off_since) >= SHUT_OFF_MS &&
            !!offAt
        const silent = !!next.location_at && now.getTime() - Date.parse(next.location_at) >= NO_SIGNAL_MS
        const endAt = shutOff ? offAt! : silent ? next.location_at! : null
        // A stay that begins with a truck already parked in that same yard is a start-up there,
        // which is how a driver changing trucks shows.
        const parkedHere =
            !!prev && prev.in_yard && prev.plant_code === next.plant_code && sameLocalDay(prev.updated_at, now)
        visits.push({
            ...base(next),
            ended_at: endAt ? new Date(Math.max(Date.parse(endAt), Date.parse(nextStart))).toISOString() : null,
            ended_by: shutOff ? 'shut_off' : silent ? 'no_signal' : null,
            started_at: nextStart,
            ...(nextStart !== prevStart ? { started_by: parkedHere ? 'engine_on' : 'arrived' } : {})
        })
    }
    if (prev && prevStart && prevStart !== nextStart) {
        const lastDay = !sameLocalDay(prev.updated_at, now)
        visits.push({
            ...base(prev),
            ended_at: lastDay ? prev.updated_at : now.toISOString(),
            ended_by: lastDay || !operating ? 'day_end' : 'left',
            started_at: prevStart
        })
    }
    return visits
}

/** One entry per stay, keeping the earliest end any change gave it. */
export function uniqueVisits(visits: YardVisit[]): YardVisit[] {
    const byKey = new Map<string, YardVisit>()
    for (const visit of visits) {
        const key = `${visit.samsara_id}|${Date.parse(visit.started_at)}`
        const held = byKey.get(key)
        if (!held || (visit.ended_at && (!held.ended_at || Date.parse(visit.ended_at) < Date.parse(held.ended_at)))) {
            byKey.set(key, visit)
        }
    }
    return [...byKey.values()]
}
