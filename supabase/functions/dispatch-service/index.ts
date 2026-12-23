// @ts-ignore
import { createClient } from 'npm:@supabase/supabase-js@2.45.4'

// @ts-ignore
import { requireAuthenticated } from '../_shared/services/SessionAuthService.ts'
// @ts-ignore
import { errorResponse, getCorsHeaders, handleOptions, jsonResponse } from '../_shared/utils/CORSUtility.ts'

// Also takes the day's AUJS load schedule and orders from the same desk. It keeps each order in `dispatch_orders`
// as history, and the day as it stands on `dispatch_feed`, so the
// page can show each plant's yards and mark it behind schedule the moment a load misses its leave time.
// Takes the yard snapshot the Samsara bridge reads on the dispatch desk. The bridge hands it to a
// signed-in Smyrna Tools tab, which posts it here under that user's session. It keeps
// `dispatch_yard_trucks` current for every mixer it has matched, at every hour: in plant hours a
// truck's yard clock starts when it rolls into a plant's yard, or when its engine first turns on
// there in the morning, and clears when it leaves; the moment a running truck shuts off, in a yard
// or anywhere else, is kept until it starts again.

const TIME_ZONE = 'America/Chicago'
/** A Samsara timestamp older than this is replaced by the time the snapshot arrived. */
const MAX_LOCATION_LAG_MS = 120_000
/** A truck off this long in a yard is shut off: its stay on the clock is over. */
const SHUT_OFF_MS = 15 * 60_000
/** A truck Samsara has not heard from this long is no longer counted as waiting in the yard. */
const NO_SIGNAL_MS = 10 * 60_000
/** Samsara places that are never a job site: ready-mix yards (RMX_TX_<code>_<town>) and shops. */
const NOT_A_SITE_PATTERN = /^(RMX|SHOP)_/
/** Samsara names its yards RMX_TX_<code>_<town>. */
const PLACE_CODE_PATTERN = /^RMX_[A-Z]{2}_(\d{3,5})_/
/** AUJS tickets name a plant by the same code: "14005 - SAN LEON", "14115-Junction RMC". */
const TICKET_PLANT_PATTERN = /^(\d{5})(?!\d)/

/** A truck that has loaded today may stand in a shop's area until its yard clock reaches this, since
 *  drivers stop there between loads. One that has not loaded today is at the shop once it stops. */
const SHOP_GRACE_MS = 45 * 60_000

/** Degrees, about 10 m: a truck already in a shop's area leaves it only once this far out, so a parked
 *  truck whose GPS drifts over the edge stays put. */
const SHOP_EDGE_DEG = 0.0001

interface ShopArea {
    plant: string
    name: string
    north: number
    south: number
    west: number
    east: number
}

/** The shop and its apron at each plant that has one. Samsara's own shop fences cover only the
 *  building, inside the fence of the plant, so a truck by the shop door reads as in the yard. */
const SHOP_AREAS: ShopArea[] = [
    { plant: '403', name: 'SHOP_TX_14701_Baytown', north: 29.76512, south: 29.76442, west: -94.9212, east: -94.92055 },
    { plant: '408', name: 'SHOP_TX_14703_Conroe', north: 30.30771, south: 30.30699, west: -95.47733, east: -95.47655 },
    {
        plant: '410',
        name: 'SHOP_TX_14704_Freeport',
        north: 28.99109,
        south: 28.99052,
        west: -95.33512,
        east: -95.33443
    },
    { plant: '453', name: 'SHOP_TX_14742_Bryan', north: 30.66189, south: 30.66121, west: -96.41065, east: -96.40982 },
    {
        plant: '455',
        name: 'SHOP_TX_14714_Huntsville - Champion Road',
        north: 30.70636,
        south: 30.70599,
        west: -95.51065,
        east: -95.51006
    }
]

interface SnapshotVehicle {
    id: string
    name: string
    engineOn: boolean
    isMoving: boolean
    placeName: string
    address: string
    latitude: number | null
    longitude: number | null
    locationTime: number | null
}

interface YardRow {
    samsara_id: string
    truck_name: string
    mixer_id: string | null
    plant_code: string | null
    last_plant_code: string | null
    place_name: string | null
    in_yard: boolean
    engine_on: boolean
    is_moving: boolean
    active?: boolean
    timer_started_at: string | null
    yard_since: string | null
    location_at: string | null
    shut_off_at: string | null
    engine_off_since: string | null
    location_label: string | null
    site_since: string | null
    site_address: string | null
    updated_at: string
}

interface YardVisit {
    samsara_id: string
    started_at: string
    truck_name: string
    mixer_id: string | null
    plant_code: string
    ended_at: string | null
    ended_by: 'left' | 'shut_off' | 'no_signal' | 'day_end' | null
    started_by?: 'arrived' | 'engine_on'
}

interface ScheduledLoad {
    plant: string
    order: string
    load: number | null
    ticketed: number
    status: string
    customer: string
    onJob: string | null
    leaveBy: string | null
}

/** Order statuses that still have trucks to send: S To Be Shipped and P Shipping. */
const SHIPPING_STATUSES = new Set(['S', 'P'])
const MAX_LOADS = 400

function isoOrNull(value: unknown): string | null {
    if (typeof value !== 'string') return null
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/** A test order (a COD test, usually at 403) or one with no real customer: its customer or dispatch
 *  notes say TEST, or the customer is a single character. It is not real work for the plant. */
function isTestOrder(l: any): boolean {
    const customer = String(l?.customer ?? '').trim()
    return customer.length < 2 || /\btest\b/i.test(customer) || /\btest\b/i.test(String(l?.notes ?? ''))
}

function parseLoads(body: any): ScheduledLoad[] | null {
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

interface DayOrder {
    id: string
    number: string | null
    plant: string
    customer: string
    status: string
    shipped: number
    remaining: number
    ticketed: number
    load: number | null
    on_job: string | null
    minutes_late: number
}

/** The day's orders as AUJS has them, Will Call and On Hold included. The load schedule's quantity is what
 *  an order has left, so an order in progress that is no longer on it was closed and has nothing left. Null
 *  when the orders were not sent. */
function dayOrders(body: any, now: Date): DayOrder[] | null {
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
function yardsByPlant(orders: DayOrder[]): Record<string, { total: number; remaining: number }> {
    const plants: Record<string, { total: number; remaining: number }> = {}
    for (const order of orders) {
        const plant = (plants[order.plant] ??= { remaining: 0, total: 0 })
        plant.total += order.shipped + order.remaining
        plant.remaining += order.remaining
    }
    return plants
}

interface PlantLoads {
    yards: number
    loads: number
    first: string
    last: string
    /** When each truck last loaded, by the number in its name: AUJS writes "bay28" or "28" for BAY28. */
    trucks?: Record<string, string>
}

/** What each plant has loaded today by its AUJS tickets: yards, loads, when the first and last were
 *  ticketed, and each truck's last. A load counts at the plant that loaded it, whichever plant took the order. Null when the
 *  tickets were not sent. */
function loadsByPlant(body: any, plantBySamsaraCode: Map<string, string>): Record<string, PlantLoads> | null {
    if (!Array.isArray(body?.tickets)) return null
    const testOrders = new Set<string>()
    for (const o of body.orders ?? []) if (isTestOrder(o)) testOrders.add(String(o?.id))
    for (const l of body.loads ?? []) if (isTestOrder(l)) testOrders.add(String(l?.orderId))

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
function loadedByTruck(body: any): Record<string, string> | null {
    if (!body?.loaded || typeof body.loaded !== 'object' || Array.isArray(body.loaded)) return null
    const trucks: Record<string, string> = {}
    for (const [name, value] of Object.entries(body.loaded)) {
        const number = digitsOf(name)
        const at = isoOrNull(value)
        if (number && at && !(trucks[number] >= at)) trucks[number] = at
    }
    return trucks
}

/** True when a truck has an AUJS ticket today at any plant. */
function hasLoadedToday(plants: Record<string, PlantLoads> | null, truckName: string, now: Date): boolean {
    const number = digitsOf(truckName)
    return Object.values(plants ?? {}).some((plant) => sameLocalDay(plant.trucks?.[number] ?? null, now))
}

/** A snapshot with the day's orders stands this long against ones sent without them. */
const YARDS_STAND_MS = 10 * 60_000

/** True while a snapshot with today's orders is recent enough to keep. A desk tab still running an
 *  extension older than 1.3.0 sends the loads alone, and must not clear what the newer one sent. */
async function hasRecentYards(supabase: any, now: Date): Promise<boolean> {
    const { data } = await supabase.from('dispatch_feed').select('aujs_yards_at').eq('id', 1).maybeSingle()
    const at = data?.aujs_yards_at
    return !!at && now.getTime() - new Date(at).getTime() < YARDS_STAND_MS
}

/** Local date and minutes since midnight in the plants' time zone. */
function localClock(date: Date): { minutes: number; day: string } {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(date)
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
    return {
        minutes: parseInt(get('hour'), 10) * 60 + parseInt(get('minute'), 10),
        day: `${get('year')}-${get('month')}-${get('day')}`
    }
}

/** Every day, 6 AM to 5 PM plant time. */
function isOperatingHours(date: Date): boolean {
    const { minutes } = localClock(date)
    return minutes >= 360 && minutes < 1020
}

function sameLocalDay(iso: string | null, now: Date): boolean {
    return !!iso && localClock(new Date(iso)).day === localClock(now).day
}

/** Samsara's code for a plant: five-digit codes match as they are; a three-digit 4xx code is
 *  140 plus its last two digits (403 Baytown is 14003). */
function samsaraCode(plantCode: string): string | null {
    const code = String(plantCode || '').trim()
    if (/^\d{5}$/.test(code)) return code
    if (/^\d{3}$/.test(code)) return `140${code.slice(1)}`
    return null
}

/** Each plant's code in Smyrna Tools by its Samsara code, the codes it shares a yard with included. */
function plantsBySamsaraCode(plants: any[] | null): Map<string, string> {
    const byCode = new Map<string, string>()
    for (const plant of plants ?? []) {
        for (const code of [plant.plant_code, ...(plant.colocated_alias_codes ?? [])]) {
            const sc = samsaraCode(code)
            if (sc && !byCode.has(sc)) byCode.set(sc, plant.plant_code)
        }
    }
    return byCode
}

function digitsOf(value: string): string {
    return String(value || '').replace(/\D/g, '')
}

/** Finds the Smyrna Tools mixer for a Samsara vehicle name. Samsara prefixes units (BAY35, TX176,
 *  MM8160) and writes some West Texas units with a leading 9 (VUL95478 for 5478). A name with
 *  letters after its number (13ARM) belongs to another fleet and never matches. */
function matchMixer(name: string, mixersByNumber: Map<string, string>): string | null {
    if (!/^[A-Za-z-]*\d+$/.test(String(name || '').trim())) return null
    const digits = digitsOf(name)
    if (!digits) return null
    if (mixersByNumber.has(digits)) return mixersByNumber.get(digits)!
    if (digits.length === 5 && digits.startsWith('9') && mixersByNumber.has(digits.slice(1))) {
        return mixersByNumber.get(digits.slice(1))!
    }
    return null
}

function parseSnapshot(body: any): SnapshotVehicle[] | null {
    if (!body || !Array.isArray(body.vehicles)) return null
    return body.vehicles
        .filter((v: any) => v && v.id != null && typeof v.name === 'string')
        .map((v: any) => ({
            // Samsara reports 'on', 'idle' (running, standing still) or 'off'.
            engineOn: typeof v.engineState === 'string' ? v.engineState !== 'off' : v.engineOn === true,
            id: String(v.id),
            isMoving: v.isMoving === true,
            locationTime: Number.isFinite(v.locationTime) ? Number(v.locationTime) : null,
            name: v.name.trim(),
            address: typeof v.address === 'string' ? v.address.slice(0, 200) : '',
            latitude: Number.isFinite(v.latitude) ? v.latitude : null,
            longitude: Number.isFinite(v.longitude) ? v.longitude : null,
            placeName: typeof v.placeName === 'string' ? v.placeName : ''
        }))
}

/** The shop area a truck is in, or null. One only driving through is not in the shop until it stops. */
function shopAreaOf(vehicle: SnapshotVehicle, prev: YardRow | undefined): ShopArea | null {
    const { latitude, longitude } = vehicle
    if (latitude === null || longitude === null) return null
    const area = SHOP_AREAS.find((shop) => {
        const edge = prev?.place_name === shop.name ? SHOP_EDGE_DEG : 0
        return (
            latitude <= shop.north + edge &&
            latitude >= shop.south - edge &&
            longitude >= shop.west - edge &&
            longitude <= shop.east + edge
        )
    })
    if (!area || (vehicle.isMoving && prev?.place_name !== area.name)) return null
    return area
}

/** True while a truck in a shop's area is still working the plant: it has loaded today, was not
 *  already at the shop, and has not stood in the yard past the limit. */
function isBetweenLoads(shop: ShopArea, prev: YardRow | undefined, loadedToday: boolean, now: Date): boolean {
    if (!loadedToday || prev?.place_name === shop.name) return false
    const since = prev?.in_yard && sameLocalDay(prev.yard_since, now) ? Date.parse(prev.yard_since!) : now.getTime()
    return now.getTime() - since < SHOP_GRACE_MS
}

/** When a clock should read as started: Samsara's own time, unless it lags too far behind. */
function startTime(vehicle: SnapshotVehicle, now: Date): string {
    const t = vehicle.locationTime
    if (t && t <= now.getTime() && now.getTime() - t <= MAX_LOCATION_LAG_MS) return new Date(t).toISOString()
    return now.toISOString()
}

/** The next state of one mixer. In a yard, its stay runs from when it rolled in, or from when its
 *  engine first turned on there that day, and is followed at every hour; in plant hours that stay
 *  is its clock, so a truck already waiting when the plant opens shows its whole wait. Out of a
 *  yard it has no stay. Wherever it is, the moment its engine goes from on to off is kept until it
 *  turns back on. */
function nextRow(
    vehicle: SnapshotVehicle,
    plantCode: string | null,
    mixerId: string,
    prev: YardRow | undefined,
    now: Date,
    operating: boolean
): YardRow {
    const prevToday = prev && sameLocalDay(prev.updated_at, now) ? prev : undefined
    let stay: string | null = null
    if (plantCode) {
        const prevStay = prevToday?.yard_since ?? prevToday?.timer_started_at ?? null
        const runningTimer =
            prevToday && prevToday.in_yard && prevToday.plant_code === plantCode && sameLocalDay(prevStay, now)
                ? prevStay
                : null
        const arrivedBack = !!prevToday && (!prevToday.in_yard || prevToday.plant_code !== plantCode)
        // Starting again after a shut-off is a new stay, with a clock of its own.
        const restarted =
            vehicle.engineOn &&
            !!prevToday &&
            !prevToday.engine_on &&
            !!prevToday.engine_off_since &&
            now.getTime() - Date.parse(prevToday.engine_off_since) >= SHUT_OFF_MS
        // So is coming back after Samsara lost the truck for a while: the truck had already gone
        // silent at the last reading. A gap in the feed itself, when no readings came in at all,
        // leaves every stay running.
        const regained =
            !!prevToday?.location_at &&
            !!vehicle.locationTime &&
            Date.parse(prevToday.updated_at) - Date.parse(prevToday.location_at) >= NO_SIGNAL_MS
        stay = restarted || regained ? null : runningTimer
        if (!stay && (arrivedBack || vehicle.engineOn)) stay = startTime(vehicle, now)
    }
    // Yard clocks show only in plant hours; the stay under them is kept at any hour.
    const timer = operating ? stay : null
    // When the engine went off, kept only while every reading since says off. A truck first seen
    // off counts from now, so it is never called off on a guess.
    let offSince: string | null = null
    if (!vehicle.engineOn) {
        offSince =
            prevToday && !prevToday.engine_on && sameLocalDay(prevToday.engine_off_since, now)
                ? prevToday.engine_off_since
                : startTime(vehicle, now)
    }
    // Only a shut-off inside a plant yard is kept.
    let shutOff: string | null = null
    if (plantCode && !vehicle.engineOn) {
        if (prevToday?.engine_on) shutOff = startTime(vehicle, now)
        else if (prevToday?.in_yard && sameLocalDay(prevToday.shut_off_at, now)) shutOff = prevToday.shut_off_at
    }
    // A job site is where a mixer stops away from the yards and shops. Its clock keeps running while
    // the truck stays at the same street address, so moving around the site does not reset it.
    let siteSince: string | null = null
    let siteAddress: string | null = null
    if (!plantCode && !NOT_A_SITE_PATTERN.test(vehicle.placeName) && vehicle.address) {
        if (prevToday?.site_since && prevToday.site_address === vehicle.address) {
            siteSince = prevToday.site_since
            siteAddress = prevToday.site_address
        } else if (!vehicle.isMoving) {
            siteSince = startTime(vehicle, now)
            siteAddress = vehicle.address
        }
    }
    return {
        engine_off_since: offSince,
        engine_on: vehicle.engineOn,
        in_yard: !!plantCode,
        last_plant_code: plantCode || prevToday?.last_plant_code || null,
        is_moving: vehicle.isMoving,
        location_at: vehicle.locationTime ? new Date(vehicle.locationTime).toISOString() : null,
        location_label: vehicle.address || vehicle.placeName || null,
        mixer_id: mixerId,
        place_name: vehicle.placeName || null,
        plant_code: plantCode,
        samsara_id: vehicle.id,
        shut_off_at: shutOff,
        site_address: siteAddress,
        site_since: siteSince,
        timer_started_at: timer,
        truck_name: vehicle.name,
        yard_since: stay,
        updated_at: now.toISOString()
    }
}

/** The one rule for whether a truck counts in any group: heard from by Samsara in the last 10
 *  minutes, engine not off for 15 minutes or more, and not at a plant's shop. Its answer is saved as
 *  `active` on each truck, which the Dispatch page and the plant readings job both read. */
function isActiveRow(row: YardRow, now: Date): boolean {
    if (!row.location_at || now.getTime() - Date.parse(row.location_at) >= NO_SIGNAL_MS) return false
    if (!row.engine_on && row.engine_off_since && now.getTime() - Date.parse(row.engine_off_since) >= SHUT_OFF_MS) {
        return false
    }
    return !String(row.place_name || '').startsWith('SHOP_')
}

/** Why Samsara's own report for a truck this minute says it should count nowhere, or null when it
 *  should count: no report in the last 10 minutes, at a shop and not between loads, or engine off
 *  now after reading off since 15 minutes ago or longer. Read from the snapshot, not the saved row. */
function samsaraInactiveReason(
    sent: SnapshotVehicle,
    shop: ShopArea | null,
    betweenLoads: boolean,
    prev: YardRow | undefined,
    now: Date
): string | null {
    if (!sent.locationTime || now.getTime() - sent.locationTime >= NO_SIGNAL_MS) return 'no_signal'
    if ((shop && !betweenLoads) || (!betweenLoads && sent.placeName.startsWith('SHOP_'))) return 'shop'
    if (
        !sent.engineOn &&
        !prev?.engine_on &&
        !!prev?.engine_off_since &&
        now.getTime() - Date.parse(prev.engine_off_since) >= SHUT_OFF_MS
    ) {
        return 'engine_off'
    }
    return null
}

/** How one tick changes a mixer's yard stays: the stay on its clock now, closed once it has been
 *  shut off 15 minutes, and the stay it had before, closed when that clock went away. */
function visitChanges(prev: YardRow | undefined, next: YardRow, now: Date, operating: boolean): YardVisit[] {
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
function uniqueVisits(visits: YardVisit[]): YardVisit[] {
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

Deno.serve(async (req) => {
    const origin = req.headers.get('origin')
    if (req.method === 'OPTIONS') return handleOptions(origin)
    const headers = getCorsHeaders(origin)
    if (req.method !== 'POST') return errorResponse('Method not allowed', headers, 405)

    // @ts-ignore Deno env
    const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
        auth: { autoRefreshToken: false, persistSession: false }
    })
    let body: any = {}
    try {
        body = await req.json()
    } catch {
        return errorResponse('Body must be JSON', headers, 400)
    }
    const auth = await requireAuthenticated(supabase, req, headers, body)
    if (auth instanceof Response) return auth
    const now = new Date()

    // The yard score's limit is one number for everybody, kept on the feed row every open page follows.
    if (body.source === 'settings') {
        const minutes = body.minutes
        if (!Number.isInteger(minutes) || minutes < 1 || minutes > 120) {
            return errorResponse('minutes must be a whole number from 1 to 120', headers, 400)
        }
        const { error } = await supabase.from('dispatch_feed').update({ score_minutes: minutes }).eq('id', 1)
        if (error) return errorResponse('Could not save the setting', headers, 500)
        return jsonResponse({ ok: true }, headers)
    }

    if (body.source === 'aujs') {
        let update: Record<string, unknown>
        let orders: DayOrder[] | null = null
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
                const { data: plants, error } = await supabase
                    .from('plants')
                    .select('plant_code, colocated_alias_codes')
                if (error) return errorResponse('Could not read plants', headers, 500)
                update.aujs_plants = loadsByPlant(body, plantsBySamsaraCode(plants))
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
        return jsonResponse({ ok: true }, headers)
    }

    if (body.status && body.status !== 'live') {
        await supabase
            .from('dispatch_feed')
            .update({
                detail: String(body.detail || '').slice(0, 300),
                last_push_at: now.toISOString(),
                status: String(body.status).slice(0, 20)
            })
            .eq('id', 1)
        return jsonResponse({ ok: true }, headers)
    }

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
        supabase.from('dispatch_yard_trucks').select('*'),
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
})
