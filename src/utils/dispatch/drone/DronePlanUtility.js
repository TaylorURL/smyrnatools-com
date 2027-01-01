import { footprint } from './DroneBatchPlantUtility'
import { ROAD, yardOf } from './DroneGroundUtility'

const rad = Math.PI / 180
/** The point `d` metres ahead of `p` and `side` metres to its right, facing `a`. */
export const step = (p, a, d, side = 0) => ({
    x: p.x + Math.cos(a) * d - Math.sin(a) * side,
    z: p.z + Math.sin(a) * d + Math.cos(a) * side
})
/** A truck's length and width with room to walk round it. */
const TRUCK = [13, 3.6]
/** How many places a yard keeps for trucks standing in it. */
const PLACES = 30
/** The corners of a box given as [x, y, width, depth, angle]. */
const corners = ([x, y, w, d, a]) =>
    [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1]
    ].map(([i, j]) => [
        x + (Math.cos(a * rad) * i * w - Math.sin(a * rad) * j * d) / 2,
        y + (Math.sin(a * rad) * i * w + Math.cos(a * rad) * j * d) / 2
    ])
/** Whether two boxes overlap, by looking for a line that separates them. */
function overlap(one, two) {
    const shapes = [corners(one), corners(two)]
    return [one[4], one[4] + 90, two[4], two[4] + 90].every((a) => {
        const [p, q] = shapes.map((shape) => shape.map(([x, y]) => x * Math.cos(a * rad) + y * Math.sin(a * rad)))
        return Math.max(...p) > Math.min(...q) && Math.max(...q) > Math.min(...p)
    })
}
/** Whether a point is inside a traced outline. */
const inside = (x, y, shape) =>
    shape.reduce((is, [ax, ay], i) => {
        const [bx, by] = shape[(i || shape.length) - 1]
        return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !is : is
    }, false)
/**
 * Every place a truck can stand in a yard: where its trucks are seen to wait and park first, then rows beside the
 * parking, never on top of a building, a pile, a machine, the loading and slump spots or one another.
 */
function standing(Y) {
    const walls = (Y.wall || []).flatMap((points) =>
        points.slice(1).flatMap(([x, y], i) => {
            const [px, py] = points[i]
            return [[(x + px) / 2, (y + py) / 2, Math.hypot(x - px, y - py), 1, Math.atan2(y - py, x - px) / rad]]
        })
    )
    const ahead = ([x, y, a], d, side = 0) => [
        x + Math.cos(a * rad) * d - Math.sin(a * rad) * side,
        y + Math.sin(a * rad) * d + Math.cos(a * rad) * side,
        a
    ]
    const box = (place, [w, d] = TRUCK) => [...ahead(place, -2.6).slice(0, 2), w, d, place[2]]
    const taken = [
        ...walls,
        ...Y.load.map((place) => [...ahead(place, 10).slice(0, 2), 30, 5, place[2]]),
        ...[...Y.slump, ...(Y.wash || [])].map((place) => box(place, [15, 6.4])),
        ...(Y.bld || []).map(([x, y, w, d, a]) => [x, y, w, d, a]),
        ...(Y.pile || []).map(([x, y, rx, ry, , , a = 0]) => [x, y, rx * 1.8, ry * 1.8, a]),
        ...(Y.rig || []).map(footprint).filter(Boolean)
    ]
    const found = []
    const offer = (place, room) => {
        const mine = box(place, room)
        if (found.length >= PLACES || taken.some((other) => overlap(mine, other))) return
        found.push(place)
        taken.push(box(place))
    }
    for (const place of [...Y.wait, ...Y.park]) offer(place, [12, 3])
    const home = Y.park[0]
    const beside = []
    for (let i = -7; i <= 7; i++)
        for (let j = -14; j <= 14; j++) {
            const place = ahead(home, i * 15, j * 4.8)
            if (corners(box(place)).every(([x, y]) => inside(x, y, Y.lot))) beside.push(place)
        }
    const far = ([x, y]) => Math.hypot(x - home[0], y - home[1])
    beside.sort((a, b) => far(a) - far(b)).forEach((place) => offer(place))
    return found
}
/** A yard's measurements and every place a truck can stand, in the model's own metres: x right, z toward the viewer. */
export function yardPlan(code) {
    const Y = yardOf(code),
        [x0, x1, y0, y1] = Y.view,
        w = Math.max(190, x1 - x0),
        gap = 5,
        d = y1 - y0 + gap + ROAD.d
    const ox = -(x0 + x1) / 2,
        oz = y1 - d / 2,
        rz = d / 2 - ROAD.d,
        X = w * ROAD.split
    const P = (x, y) => ({ x: x + ox, z: -y + oz })
    // A truck's GPS sits up by its cab, so the truck itself is a few metres behind the spot. A loading spot is where the
    // plant drops into the hopper at the truck's nose.
    const spot =
        (kind, flip) =>
        ([x, y, a]) => {
            const q = -(a + (flip ? 180 : 0)) * rad
            return { ...step(P(x, y), q, flip ? -3.8 : -2.6), a: q, kind, yard: true }
        }
    const load = Y.load.map(spot('load', true)),
        places = standing(Y),
        rest = places.map((place) => spot(Y.park.includes(place) ? 'park' : 'wait')(place)),
        wait = rest.slice(0, 2),
        slump = Y.slump.map(spot('slump'))
    const lane = (n, z, dir) =>
        Array.from({ length: n }, (_, i) => ({
            a: dir > 0 ? 0 : Math.PI,
            dir,
            kind: 'lane',
            x: -w / 2 + (dir > 0 ? X - 10 - i * 15 : 10 + i * 15),
            z: rz + z
        }))
    const room = Math.max(4, Math.floor((X - 12) / 15))
    const more = (list) => [...list, ...list.slice(0, -1).map((s) => ({ ...s, x: s.x - 7.5 * s.dir, z: s.z + 4.6 }))]
    const pad = w - X - 17,
        cols = Math.floor(pad / 6.4)
    const site = Array.from({ length: cols * 2 }, (_, i) => ({
        a: i % 2 ? -Math.PI / 2 : Math.PI / 2,
        kind: 'site',
        x: -w / 2 + X + 19 + (i >> 1) * 6.4,
        z: rz + (i % 2 ? 27.2 : 7)
    }))
    // Parked trucks fill the stalls from the far end, clear of the ones waiting, then the rows beside them
    const stalls = (is) => rest.filter((_, i) => is(places[i]))
    const parked = [
        ...stalls((place) => Y.park.includes(place)).reverse(),
        ...stalls((place) => !Y.park.includes(place) && !Y.wait.includes(place))
    ]
    return {
        P,
        X,
        d,
        gap,
        ox,
        oz,
        pad,
        rz,
        slots: {
            idle: rest,
            loading: [...load, ...wait],
            parked,
            site,
            slumping: [...slump, ...wait],
            ticketed: rest,
            toJob: more(lane(room, ROAD.job, 1)),
            toPlant: more(lane(room, ROAD.plant, -1)),
            transit: lane(room, ROAD.transit, 1),
            yard: rest
        },
        w,
        yardD: y1 - y0,
        yardW: x1 - x0
    }
}
