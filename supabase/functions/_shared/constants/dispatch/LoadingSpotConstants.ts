// @ts-ignore
import type { LoadingSpot } from '../../models/dispatch/DispatchBatching.ts'

/** Where a truck stands to load, by the AUJS plant codes that load there, measured from where trucks stood in the
 *  minutes before AUJS finished their loads, Dec 14 to 28, 2026. The Plant Load Time Report uses the same spots,
 *  from "Loading spots" in Work Website Rules & Standards, so change both together. Conroe's two sides stand 12 m
 *  apart, too close for GPS to tell apart, so they share their codes and count as one spot. */
export const LOADING_SPOTS: LoadingSpot[] = [
    { codes: ['14001'], latitude: 29.86762, longitude: -95.51952 },
    { codes: ['14002'], latitude: 29.80804, longitude: -95.21814 },
    { codes: ['14003'], latitude: 29.76394, longitude: -94.92068 },
    { codes: ['14004'], latitude: 29.76417, longitude: -94.9207 },
    { codes: ['14005'], latitude: 29.46633, longitude: -94.96352 },
    { codes: ['14006'], latitude: 29.8989, longitude: -95.31142 },
    { codes: ['14007'], latitude: 30.57652, longitude: -95.47707 },
    { codes: ['14008', '14008B', '14009'], latitude: 30.30775, longitude: -95.47768 },
    { codes: ['14008', '14008B', '14009'], latitude: 30.30767, longitude: -95.47759 },
    { codes: ['14010'], latitude: 28.99012, longitude: -95.33507 },
    { codes: ['14053'], latitude: 30.66046, longitude: -96.41018 },
    { codes: ['14055'], latitude: 30.70698, longitude: -95.51038 },
    { codes: ['14061'], latitude: 30.46883, longitude: -96.16059 },
    { codes: ['14068'], latitude: 30.98597, longitude: -95.90404 }
]

/** Baytown's trucks now and then load at the side their ticket does not name. */
export const OTHER_SIDE: Record<string, string> = { '14003': '14004', '14004': '14003' }

/** A truck this close to a loading spot is under the plant. Waiting trucks stand 35 to 50 m away. */
export const UNDER_PLANT_M = 12
/** GPS can drift off the spot for a few readings, so a truck back on it within this never left. */
export const SPOT_GAP_MS = 90_000
/** A truck still counts as on the spot for a load that AUJS finished up to this long after it was last there. */
export const LATE_FINISH_MS = 6 * 60_000
/** Standing on the spot for less than this before the load finished is driving through, not loading. */
export const LEAST_LOADING_MS = 2 * 60_000
/** AUJS ticket times have no seconds, so a truck pulled under after its ticket only when it did so this long
 *  after the ticket's minute began. */
export const AFTER_TICKET_MS = 66_000
/** A finished load belongs to a ticket written at most this long before it. */
export const LONGEST_LOAD_MS = 4 * 3600_000
