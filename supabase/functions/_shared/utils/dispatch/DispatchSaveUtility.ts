// @ts-ignore
import { NO_SIGNAL_MS, UNCHANGED_SAVE_MS } from '../../constants/dispatch/DispatchYardConstants.ts'
// @ts-ignore
import type { YardRow } from '../../models/dispatch/DispatchYard.ts'
// @ts-ignore
import { sameLocalDay } from './DispatchClockUtility.ts'

const TIME_FIELDS = [
    'engine_off_since',
    'location_at',
    'shut_off_at',
    'site_since',
    'timer_started_at',
    'yard_since'
] as const
const VALUE_FIELDS = [
    'active',
    'engine_on',
    'in_yard',
    'is_moving',
    'last_plant_code',
    'location_label',
    'mixer_id',
    'place_name',
    'plant_code',
    'road_leg',
    'site_address',
    'truck_name'
] as const

/** The database writes a time in another form than the feed does, so times are compared as moments. */
const moment = (value: string | null | undefined) => (value ? Date.parse(value) : null)

/** True when a truck's row must be written: it is new, something on it changed, its last save is from
 *  another day or 5 minutes old, or Samsara has now been silent on it for 10 minutes, which the rules
 *  for a truck heard from again read off the time of its last save. */
export function needsSave(prev: YardRow | undefined, next: YardRow, now: Date): boolean {
    if (!prev || !sameLocalDay(prev.updated_at, now)) return true
    const savedAt = Date.parse(prev.updated_at)
    if (now.getTime() - savedAt >= UNCHANGED_SAVE_MS) return true
    if (VALUE_FIELDS.some((field) => (prev[field] ?? null) !== (next[field] ?? null))) return true
    if (TIME_FIELDS.some((field) => moment(prev[field]) !== moment(next[field]))) return true
    const heardAt = moment(next.location_at)
    return heardAt !== null && now.getTime() - heardAt >= NO_SIGNAL_MS && savedAt - heardAt < NO_SIGNAL_MS
}
