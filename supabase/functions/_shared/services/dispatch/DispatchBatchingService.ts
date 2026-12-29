// @ts-ignore
import { SPOT_GAP_MS } from '../../constants/dispatch/LoadingSpotConstants.ts'
// @ts-ignore
import type { PlantBatching, SpotStay, TicketedLoad } from '../../models/dispatch/DispatchBatching.ts'
// @ts-ignore
import type { SnapshotVehicle } from '../../models/dispatch/DispatchYard.ts'
// @ts-ignore
import {
    batchingByPlant,
    mergeLoads,
    spotStayChanges,
    spotUnder,
    ticketedLoads
} from '../../utils/dispatch/DispatchBatchingUtility.ts'
// @ts-ignore
import { localClock, sameLocalDay } from '../../utils/dispatch/DispatchClockUtility.ts'

const DAY_MS = 24 * 3600_000

/** Saves which trucks are standing under a plant in one Samsara snapshot. The board does not wait on these, so a
 *  failure is only logged. */
export async function saveSpotStays(
    supabase: any,
    vehicles: SnapshotVehicle[],
    followed: Set<string>,
    now: Date
): Promise<void> {
    if (!vehicles.some(spotUnder)) return
    const { data, error } = await supabase
        .from('dispatch_spot_stays')
        .select('truck, spot, started_at, last_at, arrival_seen')
        .gte('last_at', new Date(now.getTime() - SPOT_GAP_MS).toISOString())
    if (error) return console.error('Could not read loading spots', error.message)
    const changes = spotStayChanges(vehicles, (data ?? []) as SpotStay[], followed, now)
    const { error: saveError } = await supabase
        .from('dispatch_spot_stays')
        .upsert(changes, { onConflict: 'truck,started_at' })
    if (saveError) console.error('Could not save loading spots', saveError.message)
}

/** Adds one AUJS reading's tickets and finish times to the day's loads, and counts each plant's pre-loaded and
 *  fast batched ones. Null, and logged, when they can't be read or saved. */
export async function saveBatching(
    supabase: any,
    body: any,
    finishedByTruck: Record<string, string>,
    plantBySamsaraCode: Map<string, string>,
    now: Date
): Promise<Record<string, PlantBatching> | null> {
    const [saved, stays] = await Promise.all([
        supabase
            .from('dispatch_load_times')
            .select('ship_date, side, plant_code, truck, ticketed_at, finished_at')
            .eq('ship_date', localClock(now).day),
        supabase
            .from('dispatch_spot_stays')
            .select('truck, spot, started_at, last_at, arrival_seen')
            .gte('last_at', new Date(now.getTime() - DAY_MS).toISOString())
            .order('last_at', { ascending: false })
    ])
    if (saved.error || stays.error) {
        console.error("Could not read the day's load times", (saved.error || stays.error).message)
        return null
    }
    const { changed, loads } = mergeLoads(
        saved.data as TicketedLoad[],
        ticketedLoads(body, plantBySamsaraCode, now),
        finishedByTruck
    )
    if (changed.length) {
        const { error } = await supabase
            .from('dispatch_load_times')
            .upsert(changed, { onConflict: 'truck,ticketed_at' })
        if (error) {
            console.error("Could not save the day's load times", error.message)
            return null
        }
    }
    return batchingByPlant(
        loads,
        (stays.data as SpotStay[]).filter((stay) => sameLocalDay(stay.last_at, now))
    )
}
