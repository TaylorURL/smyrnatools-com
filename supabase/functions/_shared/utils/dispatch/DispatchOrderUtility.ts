// @ts-ignore
import type { DayOrder, ScheduledLoad } from '../../models/dispatch/DispatchSchedule.ts'
// @ts-ignore
import { isoOrNull } from './DispatchClockUtility.ts'

/** Order statuses that still have trucks to send: S To Be Shipped and P Shipping. */
const SHIPPING_STATUSES = new Set(['S', 'P'])
const MAX_LOADS = 400

/** Dispatch notes that say the order itself is a quote: QUOTE on its own at the start of a part of them, or
 *  "quote only" or "quote order" anywhere. A real order may name the quote it was priced from. */
const QUOTE_NOTES = /(^|[|;])\s*quote\s*($|[|;,.:-])|\bquote\s+(only|order)\b/i

/** A test order (a COD test, usually at 403), a quote, or one with no real customer: its customer says TEST
 *  or QUOTE or is a single character, or its dispatch notes do. It is not real work for the plant. */
export function isTestOrder(l: any): boolean {
    const customer = String(l?.customer ?? '').trim()
    const notes = String(l?.notes ?? '')
    return (
        customer.length < 2 || /\b(test|quote)\b/i.test(customer) || /\btest\b/i.test(notes) || QUOTE_NOTES.test(notes)
    )
}

/** An order of a yard or less with nothing shipped holds a place on the schedule, such as the standing
 *  homeowner and contractor quotes at 403 or a safety meeting. It is not concrete to load. */
const PLACEHOLDER_YARDS = 1

/** The ids of the day's test orders, from the orders and the load schedule. */
export function testOrderIds(body: any): Set<string> {
    const ids = new Set<string>()
    for (const o of body.orders ?? []) if (isTestOrder(o)) ids.add(String(o?.id))
    for (const l of body.loads ?? []) if (isTestOrder(l)) ids.add(String(l?.orderId))
    return ids
}

/** The plant each of the day's orders is under in AUJS, by order id. */
export function plantByOrder(body: any): Map<string, string> {
    const plants = new Map<string, string>()
    for (const { id, plant } of [
        ...(body.orders ?? []),
        ...(body.loads ?? []).map((l: any) => ({ id: l?.orderId, plant: l?.plant }))
    ]) {
        const code = String(plant ?? '').trim()
        if (code && !plants.has(String(id))) plants.set(String(id), code)
    }
    return plants
}

export function parseLoads(body: any): ScheduledLoad[] | null {
    if (!Array.isArray(body?.loads)) return null
    const loads: ScheduledLoad[] = []
    for (const l of body.loads.slice(0, MAX_LOADS)) {
        const plant = String(l?.plant ?? '').trim()
        const status = String(l?.status ?? '')
            .trim()
            .toUpperCase()
        const leaveBy = isoOrNull(l?.leaveBy)
        // Only loads still to ship or shipping count: a cancelled order is neither, and test orders
        // are not real work.
        if (!/^\d{3,5}$/.test(plant) || !SHIPPING_STATUSES.has(status) || !leaveBy || isTestOrder(l)) continue
        loads.push({
            customer: String(l?.customer ?? '').slice(0, 80),
            leaveBy,
            load: Number.isFinite(Number(l?.load)) ? Number(l.load) : null,
            onJob: isoOrNull(l?.onJob),
            order: String(l?.order ?? '').slice(0, 20),
            plant,
            status,
            ticketed: Number(l?.ticketed) || 0
        })
    }
    return loads
}

/** Order statuses with nothing left to load: Complete, Cancelled, Deleted and Stop Shipping. */
const CLOSED_STATUSES = new Set(['C', 'M', 'D', 'X'])

/** The day's orders as AUJS has them, Will Call and On Hold included. The load schedule's quantity is what
 *  an order has left, so an order in progress that is no longer on it was closed and has nothing left. Null
 *  when the orders were not sent. */
export function dayOrders(body: any, now: Date): DayOrder[] | null {
    if (!Array.isArray(body?.orders) || !Array.isArray(body?.loads)) return null
    const yards = (value: unknown) => Math.max(0, Number(value) || 0)
    const symbol = (value: unknown) =>
        String(value ?? '')
            .trim()
            .toUpperCase()
    const isClosed = (status: unknown) => CLOSED_STATUSES.has(symbol(status))
    const scheduled = new Map<string, any>()
    for (const l of body.loads) scheduled.set(String(l?.orderId), l)

    const orders = new Map<string, DayOrder>()
    const add = (order: any, id: string, status: string, shipped: number, remaining: number) => {
        const plant = String(order?.plant ?? '').trim()
        if (orders.has(id) || !/^\d{3,5}$/.test(plant) || isTestOrder(order)) return
        if (!shipped && remaining > 0 && remaining <= PLACEHOLDER_YARDS) return
        const next = scheduled.get(id)
        const leaveBy = SHIPPING_STATUSES.has(symbol(next?.status)) ? isoOrNull(next?.leaveBy) : null
        orders.set(id, {
            customer: String(order?.customer ?? '').slice(0, 80),
            id,
            load: Number(next?.load) || null,
            minutes_late: leaveBy ? Math.max(0, Math.floor((now.getTime() - Date.parse(leaveBy)) / 60_000)) : 0,
            number: next?.order ? String(next.order).slice(0, 20) : null,
            on_job: isoOrNull(next?.onJob),
            plant,
            remaining,
            shipped,
            status,
            ticketed: Number(next?.ticketed) || 0
        })
    }
    for (const o of body.orders) {
        const id = String(o?.id)
        const shipped = yards(o?.shipped)
        if (o?.status === 'in_progress') {
            const next = scheduled.get(id)
            const closed = !next || isClosed(next.status)
            add(o, id, next ? symbol(next.status) : 'C', shipped, closed ? 0 : yards(next.quantity))
        } else if (!isClosed(o?.status)) add(o, id, symbol(o?.status), shipped, yards(o?.ordered))
    }
    // An order confirmed to ship with nothing ticketed yet is only on the load schedule.
    for (const l of body.loads) {
        if (!isClosed(l?.status)) add(l, String(l?.orderId), symbol(l?.status), 0, yards(l?.quantity))
    }
    return [...orders.values()]
}

/** Each plant's yards for the day: `total` is shipped plus still to load. */
export function yardsByPlant(orders: DayOrder[]): Record<string, { total: number; remaining: number }> {
    const plants: Record<string, { total: number; remaining: number }> = {}
    for (const order of orders) {
        const plant = (plants[order.plant] ??= { remaining: 0, total: 0 })
        plant.total += order.shipped + order.remaining
        plant.remaining += order.remaining
    }
    return plants
}
