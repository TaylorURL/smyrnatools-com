// @ts-ignore
import type { PlantLoads } from '../../models/dispatch/DispatchSchedule.ts'
// @ts-ignore
import { isoOrNull, sameLocalDay } from './DispatchClockUtility.ts'
// @ts-ignore
import { isTestOrder, testOrderIds } from './DispatchOrderUtility.ts'
// @ts-ignore
import { digitsOf } from './DispatchPlantUtility.ts'

/** AUJS tickets name a plant by the same code: "14005 - SAN LEON", "14115-Junction RMC". */
const TICKET_PLANT_PATTERN = /^(\d{5})(?!\d)/

/** What each plant has loaded today by its AUJS tickets: yards, loads, when the first and last were
 *  ticketed, and each truck's last. A load counts at the plant that loaded it, whichever plant took the order. Null when the
 *  tickets were not sent. */
export function loadsByPlant(body: any, plantBySamsaraCode: Map<string, string>): Record<string, PlantLoads> | null {
    if (!Array.isArray(body?.tickets)) return null
    const testOrders = testOrderIds(body)
    const plants: Record<string, PlantLoads> = {}
    for (const t of body.tickets) {
        const code = String(t?.plant ?? '').match(TICKET_PLANT_PATTERN)?.[1]
        const plantCode = code && plantBySamsaraCode.get(code)
        const first = isoOrNull(t?.first)
        const last = isoOrNull(t?.last)
        const yards = Number(t?.yards)
        const loads = Number(t?.loads)
        if (!plantCode || !first || !last || !(yards > 0) || !(loads > 0)) continue
        if (isTestOrder(t) || testOrders.has(String(t.orderId))) continue
        const plant = (plants[plantCode] ??= { first, last, loads: 0, trucks: {}, yards: 0 })
        plant.yards += yards
        plant.loads += loads
        if (first < plant.first) plant.first = first
        if (last > plant.last) plant.last = last
        for (const [name, value] of Object.entries(t.trucks ?? {})) {
            const number = digitsOf(name)
            const at = isoOrNull(value)
            if (number && at && !(plant.trucks![number] >= at)) plant.trucks![number] = at
        }
    }
    return plants
}

/** When each truck finished loading the load it is carrying, by the number in its name. Null when the
 *  feed did not send it, as an extension older than 1.6.0 does not. */
export function loadedByTruck(body: any): Record<string, string> | null {
    if (!body?.loaded || typeof body.loaded !== 'object' || Array.isArray(body.loaded)) return null
    const trucks: Record<string, string> = {}
    for (const [name, value] of Object.entries(body.loaded)) {
        const number = digitsOf(name)
        const at = isoOrNull(value)
        if (number && at && !(trucks[number] >= at)) trucks[number] = at
    }
    return trucks
}

/** The trucks' finish times that AUJS really gave. After the AUJS page reloads, a truck already on its way is sent
 *  with the time it left, and named in `loadedGuessed`. */
export function finishedByTruck(body: any): Record<string, string> {
    const guessed = Array.isArray(body?.loadedGuessed) ? body.loadedGuessed : []
    const loaded = { ...loadedByTruck(body) }
    for (const name of guessed) delete loaded[digitsOf(String(name))]
    return loaded
}

/** True when a truck has an AUJS ticket today at any plant. */
export function hasLoadedToday(plants: Record<string, PlantLoads> | null, truckName: string, now: Date): boolean {
    const number = digitsOf(truckName)
    return Object.values(plants ?? {}).some((plant) => sameLocalDay(plant.trucks?.[number] ?? null, now))
}
