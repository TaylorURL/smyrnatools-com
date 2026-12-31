// @ts-ignore
import {
    JOB_STOP_MS,
    MAX_LOCATION_LAG_MS,
    MISSED_LOAD_MS,
    MISSED_TRIP_MS,
    NO_SIGNAL_MS,
    NOT_A_SITE_PATTERN,
    SAME_SITE_NUMBERS,
    SHOP_AREAS,
    SHOP_EDGE_DEG,
    SHOP_GRACE_MS,
    SHUT_OFF_MS
} from '../../constants/dispatch/DispatchYardConstants.ts'
// @ts-ignore
import type { RoadLeg, ShopArea, SnapshotVehicle, YardRow } from '../../models/dispatch/DispatchYard.ts'
// @ts-ignore
import { sameLocalDay } from './DispatchClockUtility.ts'

export function parseSnapshot(body: any): SnapshotVehicle[] | null {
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
export function shopAreaOf(vehicle: SnapshotVehicle, prev: YardRow | undefined): ShopArea | null {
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
export function isBetweenLoads(shop: ShopArea, prev: YardRow | undefined, loadedToday: boolean, now: Date): boolean {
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

/** True when two addresses are one job site: the same address, or house numbers close together on one street. */
function isSameSite(a: string | null, b: string): boolean {
    if (!a || a === b) return a === b
    const [from, to] = [a, b].map((address) => address.match(/^(\d+)\s+(.+)$/))
    if (!from || !to || from[2] !== to[2]) return false
    return Math.abs(Number(from[1]) - Number(to[1])) <= SAME_SITE_NUMBERS
}

/** Which way a truck out of the yards is headed: to its job from when it leaves the yard, and back to a plant
 *  once it has stood at one address long enough to have been on the job. Null when no readings show it: it was not
 *  followed from the yard, was lost on its way out, or left empty. Its tickets then tell (`settledLeg`). */
function roadLeg(prev: YardRow | undefined, now: Date): RoadLeg | null {
    if (!prev || prev.road_leg === 'empty') return null
    const lost = now.getTime() - Date.parse(prev.updated_at)
    if (prev.road_leg === 'to_plant') return lost < MISSED_LOAD_MS ? 'to_plant' : null
    if (lost >= MISSED_TRIP_MS) return null
    // A long road with no house numbers keeps one address while a truck drives it, so it must be standing too.
    if (prev.site_since && !prev.is_moving && now.getTime() - Date.parse(prev.site_since) >= JOB_STOP_MS) {
        return 'to_plant'
    }
    return prev.in_yard || prev.road_leg === 'to_job' ? 'to_job' : null
}

/** The next state of one mixer. In a yard, its stay runs from when it rolled in, or from when its
 *  engine first turned on there that day, and is followed at every hour; in plant hours that stay
 *  is its clock, so a truck already waiting when the plant opens shows its whole wait. Out of a
 *  yard it has no stay. Wherever it is, the moment its engine goes from on to off is kept until it
 *  turns back on. */
export function nextRow(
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
    // the truck stays at or beside the address it stopped at, so moving around the site does not reset it.
    let siteSince: string | null = null
    let siteAddress: string | null = null
    if (!plantCode && !NOT_A_SITE_PATTERN.test(vehicle.placeName) && vehicle.address) {
        if (prevToday?.site_since && isSameSite(prevToday.site_address, vehicle.address)) {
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
        // A truck that was in a yard at the last reading of an earlier day set out from there.
        last_plant_code: plantCode || prevToday?.last_plant_code || (prev?.in_yard ? prev.plant_code : null),
        is_moving: vehicle.isMoving,
        location_at: vehicle.locationTime ? new Date(vehicle.locationTime).toISOString() : null,
        location_label: vehicle.address || vehicle.placeName || null,
        mixer_id: mixerId,
        place_name: vehicle.placeName || null,
        plant_code: plantCode,
        road_leg: plantCode ? null : roadLeg(prevToday, now),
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
 *  minutes, engine not off for 15 minutes or more, and not at a plant's shop. The feed then takes out a
 *  truck that left its yard without a load (`leftWithoutLoad`). The answer is saved as `active` on each
 *  truck, which the Dispatch page and the plant readings job both read. */
export function isActiveRow(row: YardRow, now: Date): boolean {
    if (!row.location_at || now.getTime() - Date.parse(row.location_at) >= NO_SIGNAL_MS) return false
    if (!row.engine_on && row.engine_off_since && now.getTime() - Date.parse(row.engine_off_since) >= SHUT_OFF_MS) {
        return false
    }
    return !String(row.place_name || '').startsWith('SHOP_')
}

/** Why Samsara's own report for a truck this minute says it should count nowhere, or null when it
 *  should count: no report in the last 10 minutes, at a shop and not between loads, or engine off
 *  now after reading off since 15 minutes ago or longer. Read from the snapshot, not the saved row. */
export function samsaraInactiveReason(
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
