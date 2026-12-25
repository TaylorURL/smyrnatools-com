// @ts-ignore
import { PLACE_CODE_PATTERN } from '../../constants/dispatch/DispatchYardConstants.ts'
// @ts-ignore
import type { YardRow, YardVisit } from '../../models/dispatch/DispatchYard.ts'
// @ts-ignore
import { isOperatingHours } from '../../utils/dispatch/DispatchClockUtility.ts'
// @ts-ignore
import { hasLoadedToday } from '../../utils/dispatch/DispatchLoadUtility.ts'
// @ts-ignore
import { digitsOf, matchMixer, plantsBySamsaraCode } from '../../utils/dispatch/DispatchPlantUtility.ts'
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
import { uniqueVisits, visitChanges } from '../../utils/dispatch/DispatchVisitUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'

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
                'samsara_id, truck_name, mixer_id, plant_code, last_plant_code, place_name, in_yard, engine_on, is_moving, active, timer_started_at, yard_since, location_at, shut_off_at, engine_off_since, location_label, site_since, site_address, created_at, updated_at'
            ),
        supabase.from('dispatch_feed').select('aujs_plants').eq('id', 1).maybeSingle()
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

    // The run's check against Samsara: every truck's saved `active` is compared with what Samsara
    // itself sent for it this minute (its last report time, its engine state and its place), so a
    // truck counted while Samsara has it silent, off or at a shop, or held out while Samsara has it
    // running, is named in the log.
    const countedWhileInactive: { reason: string; truck: string }[] = []
    const heldOutWhileActive: string[] = []
    for (const row of upserts) {
        const samsara = samsaraActive.get(row.samsara_id)
        if (!samsara) continue
        if (row.active && samsara.reason) countedWhileInactive.push({ reason: samsara.reason, truck: samsara.truck })
        else if (!row.active && !samsara.reason && (row.in_yard || row.site_since))
            heldOutWhileActive.push(samsara.truck)
    }
    console.log(
        JSON.stringify({
            active: upserts.filter((row) => row.active).length,
            counted_while_inactive: countedWhileInactive,
            event: 'dispatch_active_check',
            held_out_while_active: heldOutWhileActive,
            in_yard: inYard,
            samsara_inactive: [...samsaraActive.values()].filter((v) => v.reason).length,
            trucks: upserts.length
        })
    )

    if (upserts.length) {
        const { error } = await supabase.from('dispatch_yard_trucks').upsert(upserts, { onConflict: 'samsara_id' })
        if (error) return errorResponse('Could not save yard state', headers, 500)
    }
    if (visits.length) {
        const { error } = await supabase.rpc('record_dispatch_yard_visits', { visits: uniqueVisits(visits) })
        if (error) return errorResponse('Could not save yard visits', headers, 500)
    }
    await supabase
        .from('dispatch_feed')
        .update({ detail: null, last_push_at: now.toISOString(), status: 'live', trucks_in_yard: inYard })
        .eq('id', 1)
    // The bridge sends these mixers wherever they are, so a truck sent home is still seen.
    const watch = [...new Set([...previous.keys(), ...seen])]
    return jsonResponse({ inYard, ok: true, operating, watch }, headers)
}
