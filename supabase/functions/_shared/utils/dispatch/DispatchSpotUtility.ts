// @ts-ignore
import { LOADING_SPOTS } from '../../constants/dispatch/LoadingSpotConstants.ts'
// @ts-ignore
import type { SnapshotVehicle, TruckSpot, TruckSpots } from '../../models/dispatch/DispatchYard.ts'
// @ts-ignore
import { metresApart } from './DispatchBatchingUtility.ts'

/** A truck this close to a loading spot is on or beside that plant's property. */
const BY_PLANT_M = 400
/** GPS wanders this far under a truck that is standing still. */
const MOVED_M = 3
/** Trucks back up slowly, so one that went further than this between two readings was driving forward. */
const LONGEST_REVERSE_M = 25

const round = (degrees: number) => Number(degrees.toFixed(6))

/** A truck's spot after a new reading: the same one until it has really moved, then the new place with its nose the way
 *  it went, or the other way when it backed there. */
function nextSpot(held: TruckSpot | undefined, latitude: number, longitude: number): TruckSpot {
    if (!held) return [round(latitude), round(longitude), null]
    const went = metresApart({ codes: [], latitude: held[0], longitude: held[1] }, latitude, longitude)
    if (went < MOVED_M) return held
    const north = latitude - held[0]
    const east = (longitude - held[1]) * Math.cos((latitude * Math.PI) / 180)
    const way = (Math.round((Math.atan2(east, north) * 180) / Math.PI) + 360) % 360
    const turned = held[2] === null ? 0 : Math.abs(((way - held[2] + 540) % 360) - 180)
    const backed = turned > 100 && went < LONGEST_REVERSE_M
    return [round(latitude), round(longitude), backed ? (way + 180) % 360 : way]
}

/** Where every truck by a plant stands now, or null when none of them has moved since `before`. */
export function nextSpots(vehicles: SnapshotVehicle[], before: TruckSpots | null | undefined): TruckSpots | null {
    const held = before ?? {}
    const spots: TruckSpots = {}
    let changed = !before
    for (const { id, latitude, longitude } of vehicles) {
        if (latitude === null || longitude === null) continue
        if (!LOADING_SPOTS.some((spot) => metresApart(spot, latitude, longitude) <= BY_PLANT_M)) continue
        spots[id] = nextSpot(held[id], latitude, longitude)
        if (spots[id] !== held[id]) changed = true
    }
    return changed || Object.keys(held).some((id) => !spots[id]) ? spots : null
}
