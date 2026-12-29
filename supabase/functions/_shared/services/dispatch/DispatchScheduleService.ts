// @ts-ignore
import type { DayOrder } from '../../models/dispatch/DispatchSchedule.ts'
// @ts-ignore
import { isOperatingHours, localClock } from '../../utils/dispatch/DispatchClockUtility.ts'
// @ts-ignore
import {
    finishedByTruck,
    loadedByTruck,
    loadsByPlant,
    ticketTimesByPlant
} from '../../utils/dispatch/DispatchLoadUtility.ts'
// @ts-ignore
import { dayOrders, parseLoads, yardsByPlant } from '../../utils/dispatch/DispatchOrderUtility.ts'
// @ts-ignore
import { plantsBySamsaraCode } from '../../utils/dispatch/DispatchPlantUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'
// @ts-ignore
import { saveBatching } from './DispatchBatchingService.ts'

/** A snapshot with the day's orders stands this long against ones sent without them. */
const YARDS_STAND_MS = 10 * 60_000

/** True while a snapshot with today's orders is recent enough to keep. A desk tab still running an
 *  extension older than 1.3.0 sends the loads alone, and must not clear what the newer one sent. */
async function hasRecentYards(supabase: any, now: Date): Promise<boolean> {
    const { data } = await supabase.from('dispatch_feed').select('aujs_yards_at').eq('id', 1).maybeSingle()
    const at = data?.aujs_yards_at
    return !!at && now.getTime() - new Date(at).getTime() < YARDS_STAND_MS
}

/** Saves the day's AUJS load schedule and orders, or the state the AUJS page is in. */
export async function saveSchedule(
    supabase: any,
    body: any,
    headers: Record<string, string>,
    now: Date
): Promise<Response> {
    let update: Record<string, unknown>
    let orders: DayOrder[] | null = null
    let dayLoads: Record<string, unknown> | null = null
    if (body.status) {
        update = {
            aujs_detail: String(body.detail || '').slice(0, 300),
            aujs_status: String(body.status).slice(0, 20)
        }
    } else if (!isOperatingHours(now)) {
        update = { aujs_detail: null, aujs_loads: [], aujs_status: 'closed' }
    } else {
        const loads = parseLoads(body)
        if (!loads) return errorResponse('loads must be an array', headers, 400)
        orders = dayOrders(body, now)
        if (orders) {
            update = {
                aujs_detail: null,
                aujs_loads: loads,
                aujs_status: 'live',
                aujs_yards: yardsByPlant(orders),
                aujs_yards_at: now.toISOString()
            }
        } else if (await hasRecentYards(supabase, now)) {
            update = { aujs_detail: null, aujs_status: 'live' }
        } else {
            update = { aujs_detail: null, aujs_loads: loads, aujs_status: 'live', aujs_yards: {} }
        }
        const loaded = loadedByTruck(body)
        if (loaded) update.aujs_loaded = loaded
        if (Array.isArray(body.tickets)) {
            const { data: plants, error } = await supabase.from('plants').select('plant_code, colocated_alias_codes')
            if (error) return errorResponse('Could not read plants', headers, 500)
            const byCode = plantsBySamsaraCode(plants)
            const plantLoads = loadsByPlant(body, byCode) ?? {}
            const batching = await saveBatching(supabase, body, finishedByTruck(body), byCode, now)
            for (const [code, plant] of Object.entries(plantLoads)) {
                if (batching?.[code]) plant.batching = batching[code]
            }
            update.aujs_plants = plantLoads
            const times = ticketTimesByPlant(body, byCode)
            dayLoads = Object.fromEntries(
                Object.entries(plantLoads).map(([code, { loads, yards }]) => [
                    code,
                    { loads, trucks: times[code] ?? {}, yards }
                ])
            )
        }
    }
    const { error } = await supabase
        .from('dispatch_feed')
        .update({ ...update, aujs_pushed_at: now.toISOString() })
        .eq('id', 1)
    if (error) return errorResponse('Could not save the load schedule', headers, 500)
    if (orders) {
        const { error: ordersError } = await supabase.rpc('record_dispatch_orders', {
            day: localClock(now).day,
            orders
        })
        if (ordersError) return errorResponse("Could not save the day's orders", headers, 500)
    }
    // Each plant's yards and every ticket time build the Operator Staffing history. The board does not wait on
    // them, so a failure is only logged.
    if (dayLoads) {
        const { error: loadsError } = await supabase.rpc('record_dispatch_loads', {
            day: localClock(now).day,
            plants: dayLoads
        })
        if (loadsError) console.error("Could not save the day's loads", loadsError.message)
    }
    return jsonResponse({ ok: true }, headers)
}
