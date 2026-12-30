// @ts-ignore
import type { PlantLoads } from '../../models/dispatch/DispatchSchedule.ts'
// @ts-ignore
import { isoOrNull, sameLocalDay } from './DispatchClockUtility.ts'
// @ts-ignore
import { isTestOrder, plantByOrder, testOrderIds } from './DispatchOrderUtility.ts'
// @ts-ignore
import { digitsOf, plantOfCode } from './DispatchPlantUtility.ts'

/** AUJS tickets name a plant by the same code: "14005 - SAN LEON", "14115-Junction RMC". */
const TICKET_PLANT_PATTERN = /^(\d{5})(?!\d)/

/** The day's real tickets with yards, each with the plant that loaded it. Test orders and other plants are left out. */
function countedTickets(body: any, plantBySamsaraCode: Map<string, string>): { plantCode: string; ticket: any }[] {
    const testOrders = testOrderIds(body)
    const counted: { plantCode: string; ticket: any }[] = []
    for (const ticket of body.tickets) {
        const code = String(ticket?.plant ?? '').match(TICKET_PLANT_PATTERN)?.[1]
        const plantCode = code && plantBySamsaraCode.get(code)
        if (!plantCode || !isoOrNull(ticket.first) || !isoOrNull(ticket.last)) continue
        if (!(Number(ticket.yards) > 0) || !(Number(ticket.loads) > 0)) continue
        if (isTestOrder(ticket) || testOrders.has(String(ticket.orderId))) continue
        counted.push({ plantCode, ticket })
    }
    return counted
}

/** What each plant has loaded today by its AUJS tickets: yards, loads, when the first and last were
 *  ticketed, and each truck's last. A load counts at the plant that loaded it, whichever plant took the order;
 *  `jobs` names that other plant. Null when the tickets were not sent. */
export function loadsByPlant(body: any, plantBySamsaraCode: Map<string, string>): Record<string, PlantLoads> | null {
    if (!Array.isArray(body?.tickets)) return null
    const plants: Record<string, PlantLoads> = {}
    const orderPlants = plantByOrder(body)
    for (const { plantCode, ticket } of countedTickets(body, plantBySamsaraCode)) {
        const first = isoOrNull(ticket.first)!
        const last = isoOrNull(ticket.last)!
        const plant = (plants[plantCode] ??= { first, jobs: {}, last, loads: 0, trucks: {}, yards: 0 })
        const jobPlant = plantOfCode(orderPlants.get(String(ticket.orderId)), plantBySamsaraCode)
        plant.yards += Number(ticket.yards)
        plant.loads += Number(ticket.loads)
        if (first < plant.first) plant.first = first
        if (last > plant.last) plant.last = last
        for (const [name, value] of Object.entries(ticket.trucks ?? {})) {
            const number = digitsOf(name)
            const at = isoOrNull(value)
            if (!number || !at || plant.trucks![number] >= at) continue
            plant.trucks![number] = at
            if (jobPlant && jobPlant !== plantCode) plant.jobs![number] = jobPlant
            else delete plant.jobs![number]
        }
    }
    return plants
}

/** Every ticket time each truck had today at each plant, oldest first. An extension that does not send `times`
 *  gives a truck's last ticket on each order alone. */
export function ticketTimesByPlant(
    body: any,
    plantBySamsaraCode: Map<string, string>
): Record<string, Record<string, string[]>> {
    const plants: Record<string, Record<string, string[]>> = {}
    if (!Array.isArray(body?.tickets)) return plants
    for (const { plantCode, ticket } of countedTickets(body, plantBySamsaraCode)) {
        const trucks = (plants[plantCode] ??= {})
        for (const [name, value] of Object.entries(ticket.times ?? ticket.trucks ?? {})) {
            const number = digitsOf(name)
            const times = [value]
                .flat()
                .map(isoOrNull)
                .filter((at): at is string => !!at)
            if (number && times.length) trucks[number] = [...new Set([...(trucks[number] ?? []), ...times])].sort()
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
