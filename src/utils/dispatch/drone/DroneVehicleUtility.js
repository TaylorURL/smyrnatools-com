import * as THREE from 'three'

import { bar, box, cyl, dice, profile as shaped, rbox as softBox } from './DroneShapeUtility'

const R = Math.PI / 180,
    X = Math.PI / 2
const PAINT = ['#eceded', '#2b2e33', '#8c1c22', '#b9bec3', '#39506e', '#eceded', '#6c7177', '#c9c4b6']
const RUBBER = '#1c1e20'

/** There are hundreds of these, so their edges are softened with one step. */
const profile = (points, width, bevel) => shaped(points, width, bevel, 1)
const rbox = (x, y, z, r) => softBox(x, y, z, r, 1)

/** Places shapes round a vehicle's middle as forward, up and to its right. */
function rig(k, [x, y, deg]) {
    const spot = { at: [x, 0, -y], rot: [0, deg * R, 0] }
    return (mat, shape, along, up, side, color) => k.add(mat, shape.translate(along, up, side), { ...spot, color })
}
function wheels(put, axles, half, r = 0.35, wide = 0.26) {
    for (const u of axles)
        for (const s of [-1, 1]) {
            put('dark', cyl(r, wide, 14).rotateX(X), u, r, s * half, RUBBER)
            put('metal', cyl(r * 0.56, wide + 0.02, 10).rotateX(X), u, r, s * half, '#c3c7ca')
        }
}
function lamps(put, front, back, half, up) {
    for (const s of [-1, 1]) {
        put('light', box(0.06, 0.15, 0.34), front, up, s * half, '#fff6e0')
        put('light', box(0.06, 0.17, 0.26), back, up + 0.06, s * half, '#b3201f')
    }
}

/** A car or sport utility, its glass set into the body. */
function car(put, color, r) {
    const tall = r() < 0.45 ? 0.22 : 0
    put(
        'paint',
        profile(
            [
                [-2.2, 0.36],
                [2.15, 0.36],
                [2.24, 0.66],
                [2.05, 0.86],
                [0.95, 0.98],
                [-1.7, 1.02],
                [-2.22, 0.92]
            ],
            1.8,
            0.07
        ),
        0,
        0,
        0,
        color
    )
    put(
        'glass',
        profile(
            [
                [1, 0.95],
                [0.2, 1.42 + tall],
                [-1.25, 1.44 + tall],
                [-1.95, 0.98]
            ],
            1.56,
            0.05
        ),
        0,
        0,
        0
    )
    put('paint', rbox(1.5, 0.07, 1.44, 0.03), -0.52, 1.47 + tall, 0, color)
    wheels(put, [-1.35, 1.38], 0.82)
    lamps(put, 2.18, -2.24, 0.62, 0.7)
}
function pickup(put, color, r) {
    put(
        'paint',
        profile(
            [
                [-2.75, 0.5],
                [2.7, 0.5],
                [2.78, 0.84],
                [2.6, 1.1],
                [1.2, 1.18],
                [-2.75, 1.18]
            ],
            1.9,
            0.06
        ),
        0,
        0,
        0,
        color
    )
    put(
        'glass',
        profile(
            [
                [1.3, 1.15],
                [0.72, 1.78],
                [-0.72, 1.8],
                [-0.92, 1.15]
            ],
            1.62,
            0.05
        ),
        0,
        0,
        0
    )
    put('paint', rbox(1.5, 0.08, 1.56, 0.03), -0.02, 1.83, 0, color)
    put('dark', box(1.66, 0.06, 1.5), -1.86, 1.2, 0, '#24272a')
    if (r() < 0.3) put('steel', rbox(0.5, 0.42, 1.7, 0.05), -1.18, 1.38, 0, '#b9bdc0')
    wheels(put, [-1.72, 1.78], 0.86, 0.42, 0.28)
    lamps(put, 2.74, -2.79, 0.68, 0.94)
}
function van(put, color) {
    put(
        'paint',
        profile(
            [
                [-3, 0.45],
                [2.7, 0.45],
                [2.78, 1],
                [1.9, 1.42],
                [1.3, 2.35],
                [-3, 2.4]
            ],
            1.96,
            0.07
        ),
        0,
        0,
        0,
        color
    )
    put('glass', rbox(0.9, 0.62, 1.9, 0.05).rotateZ(-0.98), 1.62, 1.86, 0)
    wheels(put, [-1.9, 1.75], 0.9, 0.38)
    lamps(put, 2.74, -3.02, 0.72, 0.84)
}
/** A road tractor, its fifth wheel at `along` 0. */
function tractor(put, color, at) {
    put('dark', box(6.2, 0.3, 0.9), at + 1.7, 0.85, 0, '#34373b')
    put(
        'paint',
        profile(
            [
                [2, 0.9],
                [4.9, 0.9],
                [5, 1.6],
                [4.7, 2],
                [3.4, 2.15],
                [3, 3],
                [1.9, 3.3],
                [1.1, 3.3],
                [1.1, 0.9]
            ],
            2.25,
            0.08
        ),
        at,
        0,
        0,
        color
    )
    put('glass', rbox(0.12, 0.72, 1.9, 0.04).rotateZ(0.42), at + 3.18, 2.62, 0)
    for (const s of [-1, 1]) {
        put('glass', box(0.9, 0.62, 0.05), at + 2.35, 2.5, s * 1.13)
        put('metal', cyl(0.09, 3, 10), at + 0.98, 2.3, s * 1.02, '#d7dadc')
        put('metal', cyl(0.34, 1.3, 14).rotateZ(X), at + 1.9, 0.75, s * 1, '#d7dadc')
    }
    wheels(
        put,
        [-0.65, 0.65, 4.05].map((u) => at + u),
        1,
        0.5,
        0.42
    )
    lamps(put, at + 5, at - 1.5, 0.9, 1.25)
}
/** A tractor and its trailer, `len` metres in all: a van body, an end dump, or a flatbed with pipe on it. */
function semi(put, color, r, len) {
    const back = -len / 2
    const front = Math.max(back + 6, len / 2 - 3.4)
    const mid = (back + front) / 2
    const long = front - back
    tractor(put, color, front - 1.8)
    const kind = r()
    if (kind < 0.4) {
        put('siding', box(long, 2.75, 2.5), mid, 2.6, 0, '#eceeed')
        put('steel', box(long + 0.1, 0.14, 2.56), mid, 1.24, 0, '#9ea3a7')
        put('dark', box(0.04, 2.5, 0.04), back - 0.02, 2.6, 0, '#5b6066')
    } else if (kind < 0.75) {
        const tub = new THREE.CylinderGeometry(1.2, 1.2, long - 0.6, 14, 1, true, X, Math.PI)
            .rotateZ(X)
            .scale(1, 1.25, 1.04)
        put('metal', tub, mid, 2.7, 0, '#c9cdd0')
        for (const s of [-1, 1]) put('steel', box(long - 0.5, 0.14, 0.14), mid, 2.72, s * 1.25, '#d9dcde')
        put('grit', rbox(long - 1, 0.5, 2.1, 0.2), mid, 2.5, 0, '#b9a47c')
    } else {
        put('steel', box(long, 0.22, 2.5), mid, 1.35, 0, '#6b6f73')
        for (let i = 0; i < 9; i++)
            put(
                'matte',
                cyl(0.24, long - 1.2, 10).rotateZ(X),
                mid,
                1.72 + Math.floor(i / 5) * 0.44,
                (i % 5) * 0.5 - (i < 5 ? 1 : 0.75),
                '#a6a59f'
            )
    }
    wheels(put, [back + 1, back + 2.3], 1, 0.5, 0.42)
}
/** A box truck or a flatbed about 8 to 11 metres long. */
function boxTruck(put, color, len) {
    const back = -len / 2,
        nose = len / 2
    put('siding', box(len - 2.5, 2.3, 2.3), back + (len - 2.5) / 2, 2.1, 0, '#eeeeea')
    put(
        'paint',
        profile(
            [
                [nose - 2.3, 0.6],
                [nose, 0.6],
                [nose, 1.3],
                [nose - 0.7, 1.5],
                [nose - 1, 2.4],
                [nose - 2.3, 2.45]
            ],
            2.05,
            0.07
        ),
        0,
        0,
        0,
        color
    )
    put('glass', rbox(0.1, 0.7, 1.7, 0.04).rotateZ(0.32), nose - 0.82, 1.94, 0)
    put('dark', box(len - 1, 0.24, 0.9), -0.3, 0.72, 0, '#33363a')
    wheels(put, [back + 1.5, nose - 1.2], 0.94, 0.45, 0.36)
    lamps(put, nose + 0.02, back - 0.02, 0.82, 0.9)
}

/** A vehicle parked at `[x, y, degrees]`, its make told by how long it was seen to be. */
export function vehicle(k, spot, len = 4.6, color = null) {
    const r = dice(Math.abs(Math.round(spot[0] * 41 + spot[1] * 23)) + 1)
    r()
    const put = rig(k, spot)
    const paint = color || PAINT[Math.floor(r() * PAINT.length)]
    if (len >= 11) semi(put, paint, r, Math.min(21, Math.max(15, len)))
    else if (len >= 7.4) boxTruck(put, paint, len)
    else if (len >= 5.6) r() < 0.3 ? van(put, paint) : pickup(put, paint, r)
    else if (r() < 0.38) pickup(put, paint, r)
    else car(put, paint, r)
}

/** A river barge at `[x, y, length, width, degrees, colour]`, some with rock or sand aboard and some decked over. */
export function barge(k, [x, y, w, d, a, color]) {
    const turned = d > w
    const put = rig(k, [x, y, turned ? a + 90 : a])
    const len = Math.max(w, d),
        wide = Math.min(w, d)
    const r = dice(Math.abs(Math.round(x * 7 + y * 3)) + 2)
    r()
    const q = len / 2
    put(
        'paint',
        profile(
            [
                [-q, 2.3],
                [-q + 3, -0.4],
                [q - 3, -0.4],
                [q, 2.3]
            ],
            wide,
            0.05
        ),
        0,
        0,
        0,
        color
    )
    put('steel', box(len - 1, 0.14, wide - 0.2), 0, 2.36, 0, '#6a6c6b')
    if (len < 26) {
        // A push boat: two decks, a wheelhouse and its stacks
        put('paint', rbox(len * 0.52, 2.4, wide * 0.72, 0.1), -len * 0.06, 3.6, 0, '#eeede6')
        put('paint', rbox(len * 0.3, 2.3, wide * 0.55, 0.1), len * 0.02, 5.9, 0, '#eeede6')
        put('glass', rbox(len * 0.31, 0.9, wide * 0.57, 0.05), len * 0.02, 6.2, 0)
        for (const s of [-1, 1]) put('dark', cyl(0.3, 2.4, 10), -len * 0.24, 5.6, s * wide * 0.2, '#25282b')
        return
    }
    const hold = len - 8
    for (const s of [-1, 1]) {
        put('paint', box(hold, 1.3, 0.25), 0, 3, s * (wide / 2 - 1), color)
        put('paint', box(0.25, 1.3, wide - 2), s * (hold / 2), 3, 0, color)
    }
    if (r() < 0.55) {
        const load = ['#c8ab78', '#b9b6ad', '#8f9092'][Math.floor(r() * 3)]
        for (let i = 0; i < 4; i++)
            put(
                'grit',
                new THREE.ConeGeometry(1, 1, 18).scale(hold / 7, 2.3, wide * 0.4),
                (i - 1.5) * (hold / 4.3),
                3.9,
                0,
                load
            )
        put('grit', box(hold - 0.3, 0.2, wide - 2.3), 0, 2.9, 0, load)
    } else
        for (let i = 0; i < Math.round(hold / 7); i++)
            put(
                'paint',
                rbox(6.6, 0.5, wide - 1.6, 0.14),
                -hold / 2 + 3.6 + i * 7,
                3.8,
                0,
                i % 2 ? '#c9cbc8' : '#d6d7d3'
            )
}

/** A power line tower `h` metres high, its arms across the line at `deg`. */
export function pylon(k, [x, y, deg], h = 38) {
    const put = rig(k, [x, y, deg])
    const line = (from, to, r = 0.09) => put('steel', bar(from, to, r, 4), 0, 0, 0, '#a9afb3')
    const half = (up) => (up < h * 0.62 ? 3.6 - (up / (h * 0.62)) * 2.7 : 0.9)
    const levels = [0, 0.16, 0.3, 0.42, 0.53, 0.62, 0.74, 0.86, 1].map((t) => t * h)
    for (let i = 1; i < levels.length; i++) {
        const [low, high] = [levels[i - 1], levels[i]]
        const [p, q] = [half(low), half(high)]
        for (const [u, v] of [
            [1, 1],
            [1, -1],
            [-1, -1],
            [-1, 1]
        ]) {
            line([u * p, low, v * p], [u * q, high, v * q], 0.13)
            line([u * p, low, v * p], [(u * v > 0 ? u : -u) * q, high, (u * v > 0 ? -v : v) * q])
            line([u * q, high, v * q], [(u * v > 0 ? u : -u) * q, high, (u * v > 0 ? -v : v) * q])
        }
    }
    for (const t of ARMS)
        for (const s of [-1, 1]) {
            line([0.9, t * h, 0], [0, t * h + 0.4, s * 6.4], 0.11)
            line([-0.9, t * h, 0], [0, t * h + 0.4, s * 6.4], 0.11)
            line([0, t * h + 2, 0], [0, t * h + 0.4, s * 6.4], 0.08)
            line([0, t * h + 0.4, s * 6.4], [0, t * h - 1.7, s * 6.4], 0.12)
        }
}
const ARMS = [0.66, 0.79, 0.92]

/** The wires from one tower or pole to the next, sagging between. `ends` are [x, y, height] pairs. */
export function wires(k, ends, sag = 0.03, thick = 0.035) {
    for (const [[x, y, h], [x2, y2, h2]] of ends) {
        const len = Math.hypot(x2 - x, y2 - y)
        const at = (t) => [x + (x2 - x) * t, h + (h2 - h) * t - 4 * sag * len * t * (1 - t), -(y + (y2 - y) * t)]
        for (let i = 0; i < 6; i++) k.add('dark', bar(at(i / 6), at((i + 1) / 6), thick, 3), { color: '#2d3033' })
    }
}
/** Where a tower's wires hang from, as [x, y, height], one for each. */
export const hooks = ([x, y, deg], h = 38) =>
    ARMS.flatMap((t) => [-6.4, 6.4].map((s) => [x + Math.sin(deg * R) * s, y - Math.cos(deg * R) * s, t * h - 1.7]))

/** A wooden street pole with its crossarm, insulators, and now and then a transformer. */
export function streetPole(k, [x, y, deg], h = 10.5, can = false) {
    const put = rig(k, [x, y, deg])
    put('bark', cyl(0.17, h, 8, 0.11), 0, h / 2, 0, '#75624e')
    put('bark', box(0.12, 0.14, 2.4), 0, h - 0.6, 0, '#75624e')
    for (const s of [-1.05, 0, 1.05]) put('steel', cyl(0.06, 0.24, 6), 0, h - 0.42, s, '#8e949a')
    if (can) put('steel', cyl(0.3, 0.9, 12), 0.4, h - 2, 0, '#a8aeb2')
}
