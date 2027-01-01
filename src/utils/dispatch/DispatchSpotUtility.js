import YARDS from '../../constants/dispatch/DroneYards.json'

const METRES_NORTH = 111195
const METRES_EAST = 111320
/** Stages a truck has away from its plant. Every other truck is in a yard. */
export const ROAD_STAGES = ['toJob', 'transit', 'site', 'toPlant']

/** A truck's saved spot in the metres a yard is drawn in, east and north of its loading spot, with its nose at `a` degrees
 *  from east. Null when the truck is not on that yard's ground. */
export function spotInYard(code, spot) {
    const { gps, view } = YARDS[code] || {}
    if (!gps || !spot) return null
    const [latitude, longitude, heading] = spot
    const x = (longitude - gps[1]) * METRES_EAST * Math.cos((gps[0] * Math.PI) / 180)
    const y = (latitude - gps[0]) * METRES_NORTH
    const [x0, x1, y0, y1] = view
    if (x < x0 || x > x1 || y < y0 || y > y1) return null
    return { a: heading === null ? null : 90 - heading, x, y }
}

/** Every truck to draw for each plant as `{ onClock, spot, stage, truck }`, in the order of `rows`: the ones Dispatch
 *  counts, the ones parked or shut off in its yard, and any other standing on its ground, such as at its shop. */
export function trucksByPlant(rows, trucks, spots) {
    const counted = new Set()
    const plants = rows.map(({ code, rotation, yard }) => {
        const found = new Map()
        const clocks = new Set(yard.clocks.map((truck) => truck.samsara_id))
        const add = (truck, stage) => {
            const id = truck.samsara_id
            if (counted.has(id)) return
            counted.add(id)
            const spot = ROAD_STAGES.includes(stage) ? null : spotInYard(code, spots?.[id])
            found.set(id, { onClock: clocks.has(id), spot, stage, truck })
        }
        for (const { stage, truck } of rotation?.trucks || []) add(truck, stage)
        for (const truck of rotation?.transitTrucks || []) add(truck, 'transit')
        for (const truck of yard.clocks) add(truck, 'yard')
        for (const truck of yard.parked) add(truck, 'parked')
        return { add, code, found }
    })
    for (const truck of trucks) {
        const spot = spots?.[truck.samsara_id]
        if (!spot || counted.has(truck.samsara_id)) continue
        plants.find(({ code }) => spotInYard(code, spot))?.add(truck, 'parked')
    }
    return plants.map(({ found }) => [...found.values()])
}
