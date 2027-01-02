import { curve, drive } from './DroneRouteUtility'

/** Samsara is read this often, so a truck takes about this long between two spots. */
const READ_S = 9
/** A truck working this near the loading spot or slump stand is on it. */
const ON_SPOT_M = 14
/** The least room between two trucks side by side, and nose to tail. */
const SIDE_M = 3.5
const LONG_M = 11.5
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const nearest = (places, at) => places.reduce((best, place) => (apart(place, at) < apart(best, at) ? place : best))

/** Moves trucks GPS has put on top of each other apart, each by half. One on the loading spot or slump stand holds. */
function separate(places) {
    for (let round = 0; round < 8; round++)
        places.forEach((one, i) => {
            for (const two of places.slice(i + 1)) {
                const gap = apart(one, two)
                if (gap > 13) continue
                const along = { x: Math.cos(one.a), z: Math.sin(one.a) }
                const [dx, dz] = [two.x - one.x, two.z - one.z]
                const ahead = dx * along.x + dz * along.z
                const side = dz * along.x - dx * along.z
                const lined = Math.abs(Math.sin(one.a - two.a)) < 0.5
                let push = null
                if (lined && Math.abs(side) < SIDE_M && Math.abs(ahead) < LONG_M) {
                    // Out sideways, or forward and back when they are nearly nose to tail
                    const sides = SIDE_M - Math.abs(side) < LONG_M - Math.abs(ahead)
                    const by = sides ? SIDE_M - Math.abs(side) : LONG_M - Math.abs(ahead)
                    const way = (sides ? side : ahead) < 0 ? -by : by
                    push = sides ? [-along.z * way, along.x * way] : [along.x * way, along.z * way]
                } else if (!lined && gap < 7.5)
                    push = gap ? [(dx / gap) * (7.5 - gap), (dz / gap) * (7.5 - gap)] : [7.5, 0]
                if (!push) continue
                const share = one.kind !== 'gps' ? 1 : two.kind !== 'gps' ? 0 : 0.5
                if (two.kind === 'gps') Object.assign(two, { x: two.x + push[0] * share, z: two.z + push[1] * share })
                if (one.kind === 'gps')
                    Object.assign(one, { x: one.x - push[0] * (1 - share), z: one.z - push[1] * (1 - share) })
            }
        })
}

/** Where every truck in a yard stands: by its GPS, on the exact place when it is loading or slumping there, or in a place
 *  for its stage while its GPS is not known. `held` gives the place a truck has already. */
function placesFor(plan, trucks, held) {
    const places = new Map()
    const free = (list) => list.find((place) => ![...places.values()].some((other) => apart(place, other) < 4))
    const known = [...plan.rest, ...plan.slump, ...plan.load]
    const settled = (id, place) => places.set(id, place)
    for (const { id, spot, stage } of trucks) {
        if (!spot) continue
        const at = plan.P(spot.x, spot.y)
        const exact = plan[{ loading: 'load', slumping: 'slump' }[stage]]
        const on = exact?.length && nearest(exact, at)
        if (on && apart(on, at) < ON_SPOT_M && ![...places.values()].includes(on)) {
            settled(id, on)
            continue
        }
        // Until a truck has been seen to move, it faces the way trucks park nearest to it
        const angle = spot.a ?? (-nearest(known, at).a * 180) / Math.PI
        settled(id, plan.spot([spot.x, spot.y, angle]))
    }
    separate([...places.values()])
    for (const { id, spot, stage } of trucks) {
        if (spot) continue
        const list = plan.slots[stage] || plan.rest
        const before = held(id, stage)
        settled(id, (before && free([before])) || free(list) || free(plan.rest) || list.at(-1))
    }
    return places
}

/** Moves each yard's trucks as their GPS does. */
export class YardTraffic {
    constructor(fleet) {
        this.fleet = fleet
    }

    /** Takes one yard's trucks as `{ id, on, spot, stage }`. They drive to where they are now while the yard is `inView`,
     *  the real way round when it is the one in `focus`, and are simply there when it is not. */
    update(code, trucks, plan, inView, focus) {
        const { fleet } = this
        const held = (id, stage) => {
            const truck = fleet.trucks.get(id)
            return truck?.plant === code && truck.stage === stage && truck.slot?.kind !== 'gps' ? truck.slot : null
        }
        const places = placesFor(plan, trucks, held)
        const ids = new Set(trucks.map(({ id }) => id))
        for (const truck of fleet.trucks.values())
            if (truck.plant === code && !ids.has(truck.id)) {
                truck.gone = true
                if (!inView) fleet.settle(truck)
            }
        for (const { id, on, stage } of trucks) {
            const truck = fleet.truck(id)
            const was = truck.plant === code && truck.slot
            const slot = places.get(id)
            Object.assign(truck, { gone: false, on, plant: code, slot, stage })
            if (!was || !inView || fleet.still) {
                fleet.settle(truck)
                // One that has just come in, or been heard from, fades in
                if (inView && !fleet.still) truck.fade = 0
                continue
            }
            if (apart(was, slot) < 0.3) continue
            if (apart(truck, slot) < 5) {
                truck.legs = null
                continue
            }
            const others = [...places].filter(([other]) => other !== id).map(([, place]) => place)
            const from = { a: truck.a, x: truck.x, z: truck.z }
            const legs = focus === code ? drive(code, plan, from, slot, others) : [curve(from, slot)]
            const length = legs.reduce((sum, { len }) => sum + len, 0)
            for (const one of legs) one.speed = Math.max(1.5, Math.min(13, length / READ_S))
            Object.assign(truck, { legs, run: 0 })
        }
    }
}
