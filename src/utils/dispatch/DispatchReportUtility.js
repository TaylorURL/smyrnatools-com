const TIME_ZONE = 'America/Chicago'
const MINUTE_MS = 60 * 1000
/** A yard stay shorter than this is a truck passing through. */
const MIN_YARD_MINUTES = 1
/** A mixer on one job site longer than this is delayed. */
const SITE_LIMIT_MINUTES = 60

const ORDER_STATUSES = {
    B: 'Back Order',
    C: 'Complete',
    D: 'Deleted',
    F: 'FOB',
    H: 'On Hold',
    M: 'Cancelled',
    P: 'Shipping',
    S: 'To Be Shipped',
    W: 'Will Call',
    X: 'Stop Shipping'
}

/** The plant-time day of a moment, as "2026-12-21". */
export function dispatchDay(value) {
    return new Date(value).toLocaleDateString('en-CA', { timeZone: TIME_ZONE })
}

/** The day `days` after `day`. */
export function shiftDay(day, days) {
    const date = new Date(`${day}T12:00:00Z`)
    date.setUTCDate(date.getUTCDate() + days)
    return date.toISOString().slice(0, 10)
}

/** The moment `day` starts in plant time, in winter or summer time. */
export function dayStart(day) {
    const summer = new Date(`${day}T05:00:00Z`)
    return dispatchDay(summer) === day ? summer : new Date(`${day}T06:00:00Z`)
}

/** An order's status in words. An order AUJS stopped listing during the day was removed there. */
export function orderStatus(order) {
    if (order.dropped_at) return 'Removed'
    return ORDER_STATUSES[order.status] || order.status || ''
}

/** Minutes a yard stay lasted, up to its latest reading while the truck is still there. */
export function yardMinutes(stay) {
    return (new Date(stay.ended_at || stay.updated_at) - new Date(stay.started_at)) / MINUTE_MS
}

/** Minutes a job site stay lasted, up to now while the truck is still there. Null when its end was
 *  never recorded. */
export function siteMinutes(stay, now) {
    if (!stay.ended_at && dispatchDay(stay.started_at) !== dispatchDay(now)) return null
    return (new Date(stay.ended_at || now) - new Date(stay.started_at)) / MINUTE_MS
}

const sum = (list, value) => list.reduce((total, item) => total + (Number(value(item)) || 0), 0)
const longest = (list) => (list.length ? list.reduce((most, minutes) => Math.max(most, minutes), 0) : null)

/** The figures for one set of history: yards and lateness from the orders, waiting from the yard stays,
 *  delays from the job site stays. A figure with nothing recorded under it is null. */
export function summarize({ orders, siteStays, yardStays }, limit, now) {
    const kept = orders.filter((order) => !order.dropped_at)
    const late = kept.filter((order) => order.max_minutes_late > 0)
    const yard = yardStays.map(yardMinutes).filter((minutes) => minutes >= MIN_YARD_MINUTES)
    const site = siteStays.map((stay) => siteMinutes(stay, now)).filter((minutes) => minutes !== null)
    const over = yard.filter((minutes) => minutes > limit).length
    const orderFigure = (value) => (orders.length ? value : null)
    return {
        averageYard: yard.length ? sum(yard, (minutes) => minutes) / yard.length : null,
        delayed: site.length ? site.filter((minutes) => minutes >= SITE_LIMIT_MINUTES).length : null,
        lateOrders: orderFigure(late.length),
        longestSite: longest(site),
        longestYard: longest(yard),
        orderDays: new Set(kept.map((order) => order.ship_date)).size,
        orders: orderFigure(kept.length),
        overLimit: yard.length ? over : null,
        score: yard.length ? (yard.length - over) / yard.length : null,
        siteStays: site.length || null,
        worstLate: late.length ? Math.max(...late.map((order) => order.max_minutes_late)) : null,
        yardStays: yard.length || null,
        yardsOrdered: orderFigure(sum(kept, (order) => order.ordered)),
        yardsRemaining: orderFigure(sum(kept, (order) => order.remaining)),
        yardsShipped: orderFigure(sum(kept, (order) => order.shipped))
    }
}

/** The history one plant has, or one plant on one day. */
export function historyFor(history, plantCode, day) {
    const mine = (list, dayOf) => list.filter((row) => row.plant_code === plantCode && (!day || dayOf(row) === day))
    return {
        orders: mine(history.orders, (order) => order.ship_date),
        siteStays: mine(history.siteStays, (stay) => dispatchDay(stay.started_at)),
        yardStays: mine(history.yardStays, (stay) => dispatchDay(stay.started_at))
    }
}

/** A moment as a spreadsheet shows it: spreadsheets have no time zones, so plant time is written as
 *  though it were UTC. */
export function sheetTime(value) {
    if (!value) return null
    const clock = new Date(value).toLocaleString('sv-SE', { timeZone: TIME_ZONE })
    return new Date(`${clock.replace(' ', 'T')}Z`)
}
