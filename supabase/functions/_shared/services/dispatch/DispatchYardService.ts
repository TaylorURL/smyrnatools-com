// @ts-ignore
import { PLACE_CODE_PATTERN } from '../../constants/dispatch/DispatchYardConstants.ts'
// @ts-ignore
import { SPOT_GAP_MS } from '../../constants/dispatch/LoadingSpotConstants.ts'
// @ts-ignore
import type { YardRow, YardStay, YardVisit } from '../../models/dispatch/DispatchYard.ts'
// @ts-ignore
import { isOperatingHours, sameLocalDay } from '../../utils/dispatch/DispatchClockUtility.ts'
// @ts-ignore
import { hasLoadedToday } from '../../utils/dispatch/DispatchLoadUtility.ts'
// @ts-ignore
import { digitsOf, matchMixer, plantsBySamsaraCode } from '../../utils/dispatch/DispatchPlantUtility.ts'
// @ts-ignore
import { lastLoadTimes, settledLeg } from '../../utils/dispatch/DispatchRotationUtility.ts'
// @ts-ignore
import {
    isActiveRow,
    isBetweenLoads,
    nextRow,
    parseSnapshot,
    samsaraInactiveReason,
    shopAreaOf
} from '../../utils/dispatch/DispatchTruckUtility.ts'
// @ts-ignore
import { needsSave } from '../../utils/dispatch/DispatchSaveUtility.ts'
// @ts-ignore
import { nextSpots } from '../../utils/dispatch/DispatchSpotUtility.ts'
// @ts-ignore
import { uniqueVisits, visitChanges } from '../../utils/dispatch/DispatchVisitUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'
// @ts-ignore
import { saveSpotStays } from './DispatchBatchingService.ts'

/** Today's yard stays of each of these trucks, newest first. Empty when they cannot be read, which
 *  leaves every truck counted as before. */
async function staysByTruck(supabase: any, ids: string[], now: Date): Promise<Map<string, YardStay[]>> {
    const stays = new Map<string, YardStay[]>()
    if (!ids.length) return stays
    const { data, error } = await supabase
        .from('dispatch_yard_visits')
        .select('samsara_id, started_at, ended_at, started_by')
        .in('samsara_id', ids)
        .gte('started_at', new Date(now.getTime() - 24 * 3600_000).toISOString())
        .order('started_at', { ascending: false })
    if (error) console.error('Could not read yard stays', error.message)
    for (const stay of (data ?? []) as YardStay[]) {
        if (!sameLocalDay(stay.started_at, now)) continue
        const list = stays.get(stay.samsara_id)
        if (list) list.push(stay)
        else stays.set(stay.samsara_id, [stay])
    }
    return stays
}

/** Saves one Samsara snapshot: where every matched mixer is, and the yard stays it changes. */
export async function saveYardSnapshot(
    supabase: any,
    body: any,
    headers: Record<string, string>,
    now: Date
): Promise<Response> {
    // Trucks are followed at every hour, so job sites stay current overnight and on Sundays.
    const operating = isOperatingHours(now)

    const vehicles = parseSnapshot(body)
    if (!vehicles) return errorResponse('vehicles must be an array', headers, 400)

    const [
        { data: plants, error: plantsError },
        { data: mixers, error: mixersError },
        { data: existing, error: existingError },
        { data: feed, error: feedError }
    ] = await Promise.all([
        supabase.from('plants').select('plant_code, colocated_alias_codes'),
        supabase.from('mixers').select('id, truck_number, status').neq('status', 'Retired'),
        supabase
            .from('dispatch_yard_trucks')
            .select(
                'samsara_id, truck_name, mixer_id, plant_code, last_plant_code, place_name, in_yard, engine_on, is_moving, active, timer_started_at, yard_since, location_at, shut_off_at, engine_off_since, location_label, site_since, site_address, road_leg, created_at, updated_at'
            ),
        supabase
            .from('dispatch_feed')
            .select('aujs_plants, aujs_loaded, aujs_yards_at, last_push_at, status, truck_spots')
            .eq('id', 1)
            .maybeSingle()
    ])
    if (plantsError || mixersError || existingError || feedError) {
        return errorResponse('Could not read plants, mixers or yard state', headers, 500)
    }

    const plantBySamsaraCode = plantsBySamsaraCode(plants)
    const mixersByNumber = new Map<string, string>()
    for (const mixer of mixers ?? []) {
        const digits = digitsOf(mixer.truck_number)
        if (digits && !mixersByNumber.has(digits)) mixersByNumber.set(digits, mixer.id)
    }
    const previous = new Map<string, YardRow>((existing ?? []).map((row: YardRow) => [row.samsara_id, row]))

    const upserts: YardRow[] = []
    const seen = new Set<string>()
    const visits: YardVisit[] = []
    const samsaraActive = new Map<string, { reason: string | null; truck: string }>()
    let inYard = 0
    for (const sent of vehicles) {
        const prev = previous.get(sent.id)
        const match = sent.placeName.match(PLACE_CODE_PATTERN)
        let vehicle = sent
        let plantCode = (match && plantBySamsaraCode.get(match[1])) || null
        const shop = shopAreaOf(sent, prev)
        const betweenLoads =
            !!shop && isBetweenLoads(shop, prev, hasLoadedToday(feed?.aujs_plants, sent.name, now), now)
        if (betweenLoads) {
            plantCode = shop!.plant
        } else if (shop) {
            plantCode = null
            vehicle = { ...sent, address: shop.name, placeName: shop.name }
        }
        const mixerId = matchMixer(vehicle.name, mixersByNumber)
        if (!mixerId) continue
        // A truck is followed outside the plant yards only once it has been in one.
        if (!plantCode && !previous.has(vehicle.id)) continue
        seen.add(vehicle.id)
        const next = nextRow(vehicle, plantCode, mixerId, prev, now, operating)
        next.active = isActiveRow(next, now)
        samsaraActive.set(next.samsara_id, {
            reason: samsaraInactiveReason(sent, shop, betweenLoads, prev, now),
            truck: sent.name
        })
        if (plantCode && next.active) inYard += 1
        visits.push(...visitChanges(prev, next, now, operating))
        upserts.push(next)
    }
    const outside = upserts.filter((row) => row.active && !row.in_yard)
    const stays = await staysByTruck(
        supabase,
        outside.map((row) => row.samsara_id),
        now
    )
    const loadTimes = lastLoadTimes(feed?.aujs_plants, feed?.aujs_loaded, now)
    for (const row of outside) {
        const own = stays.get(row.samsara_id) ?? []
        row.road_leg = settledLeg(row, own, loadTimes, feed?.aujs_yards_at, now)
        if (row.road_leg !== 'empty') continue
        row.active = false
        samsaraActive.set(row.samsara_id, { reason: 'left_without_load', truck: row.truck_name })
    }
    for (const row of previous.values()) {
        if (seen.has(row.samsara_id)) continue
        // Samsara did not send this truck, so it counts nowhere until it is heard from again.
        if (!row.in_yard) {
            if (row.active) upserts.push({ ...row, active: false })
            continue
        }
        const gone: YardRow = {
            ...row,
            active: false,
            in_yard: false,
            is_moving: true,
            site_since: null,
            timer_started_at: null,
            updated_at: now.toISOString(),
            yard_since: null
        }
        visits.push(...visitChanges(row, gone, now, operating))
        upserts.push(gone)
    }

    // Compares every truck's saved `active` with what Samsara itself sent for it this minute, so a truck counted while
    // it is silent, off or at a shop, or held out while it is running, is named in the log.
    const countedWhileInactive: { reason: string; truck: string }[] = []
    const heldOutWhileActive: string[] = []
    for (const row of upserts) {
        const samsara = samsaraActive.get(row.samsara_id)
        if (!samsara) continue
        if (row.active && samsara.reason) countedWhileInactive.push({ reason: samsara.reason, truck: samsara.truck })
        else if (!row.active && !samsara.reason && (row.in_yard || row.site_since))
            heldOutWhileActive.push(samsara.truck)
    }
    // Every saved truck is sent to every open Dispatch page, so one with nothing new is left out.
    const changed = upserts.filter((row) => needsSave(previous.get(row.samsara_id), row, now))
    console.log(
        JSON.stringify({
            active: upserts.filter((row) => row.active).length,
            counted_while_inactive: countedWhileInactive,
            event: 'dispatch_active_check',
            held_out_while_active: heldOutWhileActive,
            in_yard: inYard,
            samsara_inactive: [...samsaraActive.values()].filter((v) => v.reason).length,
            saved: changed.length,
            trucks: upserts.length
        })
    )

    const followed = vehicles.filter((vehicle) => seen.has(vehicle.id))
    const following =
        feed?.status === 'live' && !!feed.last_push_at && now.getTime() - Date.parse(feed.last_push_at) <= SPOT_GAP_MS
    await saveSpotStays(supabase, followed, new Set(following ? previous.keys() : []), now)
    if (changed.length) {
        const { error } = await supabase.from('dispatch_yard_trucks').upsert(changed, { onConflict: 'samsara_id' })
        if (error) return errorResponse('Could not save yard state', headers, 500)
    }
    if (visits.length) {
        const { error } = await supabase.rpc('record_dispatch_yard_visits', { visits: uniqueVisits(visits) })
        if (error) return errorResponse('Could not save yard visits', headers, 500)
    }
    // The spots are large, so they go to open pages only when a truck has moved.
    const spots = nextSpots(followed, feed?.truck_spots)
    await supabase
        .from('dispatch_feed')
        .update({
            detail: null,
            last_push_at: now.toISOString(),
            status: 'live',
            trucks_in_yard: inYard,
            ...(spots ? { truck_spots: spots } : {})
        })
        .eq('id', 1)
    // The bridge sends these mixers wherever they are, so a truck sent home is still seen.
    const watch = [...new Set([...previous.keys(), ...seen])]
    return jsonResponse({ inYard, ok: true, operating, watch }, headers)
}
