// @ts-ignore
import type { ShopArea } from '../../models/dispatch/DispatchYard.ts'

/** A Samsara timestamp older than this is replaced by the time the snapshot arrived. */
export const MAX_LOCATION_LAG_MS = 120_000
/** A truck off this long in a yard is shut off: its stay on the clock is over. */
export const SHUT_OFF_MS = 15 * 60_000
/** A truck Samsara has not heard from this long is no longer counted as waiting in the yard. */
export const NO_SIGNAL_MS = 10 * 60_000
/** A truck with nothing new is still saved this often, so its last update never falls far behind. */
export const UNCHANGED_SAVE_MS = 5 * 60_000
/** Samsara places that are never a job site: ready-mix yards (RMX_TX_<code>_<town>) and shops. */
export const NOT_A_SITE_PATTERN = /^(RMX|SHOP)_/
/** Samsara names its yards RMX_TX_<code>_<town>. */
export const PLACE_CODE_PATTERN = /^RMX_[A-Z]{2}_(\d{3,5})_/
/** A truck that has loaded today may stand in a shop's area until its yard clock reaches this, since
 *  drivers stop there between loads. One that has not loaded today is at the shop once it stops. */
export const SHOP_GRACE_MS = 45 * 60_000
/** AUJS tickets are read every 2 minutes, so a truck's ticket is in the feed this long after it leaves. */
export const TICKET_READ_MS = 5 * 60_000
/** A truck out of a yard for less than this only stepped over its edge; it made no trip. */
export const NEW_TRIP_MS = 15 * 60_000
/** A truck out of the yards that stands at one address this long was on its job. Trucks wait up to
 *  7 minutes on the way to a longer stop. */
export const JOB_STOP_MS = 8 * 60_000
/** Samsara moves a truck on one job between the house numbers around it. Numbers this close on one street are
 *  one job site. */
export const SAME_SITE_NUMBERS = 20
/** A truck nobody saw leave is taken to be on its way to the job until its ticket is this old. */
export const OUTBOUND_MS = 75 * 60_000
/** Past this long without a reading, a truck may have been to its job unseen. */
export const MISSED_TRIP_MS = 10 * 60_000
/** Past this long without a reading, a truck on its way back may have loaded and left again unseen. */
export const MISSED_LOAD_MS = 30 * 60_000

/** Degrees, about 10 m: a truck already in a shop's area leaves it only once this far out, so a parked
 *  truck whose GPS drifts over the edge stays put. */
export const SHOP_EDGE_DEG = 0.0001

/** The shop and its apron at each plant that has one. Samsara's own shop fences cover only the
 *  building, inside the fence of the plant, so a truck by the shop door reads as in the yard. */
export const SHOP_AREAS: ShopArea[] = [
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
