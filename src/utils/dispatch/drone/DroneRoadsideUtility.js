import * as THREE from 'three'

import { bar, box, cyl, dice, Kit, profile, rbox } from './DroneShapeUtility'
import { streetPole, vehicle, wires } from './DroneVehicleUtility'

const X = Math.PI / 2
const WOOD = '#c79a60',
    ORANGE = '#e8681c',
    YELLOW = '#dca41c',
    DARK = '#2b2e31'

/** Places shapes round a spot `[x, z]` of the road's scene, turned `a` radians: along, up, and toward the viewer. */
function spot(k, x, z, a = 0) {
    return (mat, shape, along, up, out, color) =>
        k.add(mat, shape.translate(along, up, out), { at: [x, 0, z], color, rot: [0, a, 0] })
}

/** A tracked excavator, its boom reaching out along its heading. */
function excavator(k, x, z, a) {
    const put = spot(k, x, z, a)
    for (const s of [-1.15, 1.15]) {
        put('dark', rbox(4.1, 0.85, 0.6, 0.38), 0, 0.45, s, '#26282a')
        put('steel', rbox(3.5, 0.45, 0.64, 0.2), 0, 0.47, s, '#4a4c4d')
    }
    put('dark', cyl(0.9, 0.3, 20), 0, 1, 0, DARK)
    put('paint', rbox(3.4, 1, 2.5, 0.14), -0.4, 1.65, 0, YELLOW)
    put('paint', rbox(1, 1.2, 2.5, 0.25), -1.9, 1.75, 0, DARK)
    put('dark', rbox(1.5, 0.5, 1, 0.05), 0.5, 2.1, -0.7, '#3a3d40')
    put('glass', rbox(1.45, 1.35, 0.98, 0.08), 0.5, 2.75, -0.7)
    put('paint', rbox(1.55, 0.1, 1.06, 0.04), 0.5, 3.46, -0.7, '#efeee8')
    put(
        'paint',
        profile(
            [
                [0.7, 1.7],
                [1.1, 1.6],
                [3.5, 4.3],
                [5.6, 3.9],
                [5.7, 4.25],
                [3.4, 4.95]
            ],
            0.42,
            0.03
        ),
        0,
        0,
        0.35,
        YELLOW
    )
    put(
        'paint',
        profile(
            [
                [5.3, 4.6],
                [5.9, 4.5],
                [6.3, 1.7],
                [6, 1.6]
            ],
            0.34,
            0.03
        ),
        0,
        0,
        0.35,
        YELLOW
    )
    put('metal', bar([1.5, 1.9, 0.35], [3.2, 4.1, 0.35], 0.09), 0, 0, 0, '#d5d8da')
    put('metal', bar([3.6, 4.95, 0.35], [5.3, 4.65, 0.35], 0.08), 0, 0, 0, '#d5d8da')
    put(
        'dark',
        profile(
            [
                [6.35, 1.75],
                [6.45, 0.9],
                [5.9, 0.35],
                [5.2, 0.5],
                [5.35, 0.75],
                [5.85, 0.75],
                [6, 1.6]
            ],
            0.95,
            0.03
        ),
        0,
        0,
        0.35,
        '#8b8470'
    )
}

/** A steel building going up: its slab, columns, beams, and wall framing on one side. */
function frame(k, x, z, w, d, h) {
    const put = spot(k, x, z)
    put('block', box(w + 1, 0.3, d + 1), 0, 0.05, 0, '#c3c1b9')
    const bays = Math.round(w / 6)
    for (let i = 0; i <= bays; i++) {
        const u = -w / 2 + (i * w) / bays
        for (const s of [-1, 1]) put('steel', box(0.26, h, 0.26), u, h / 2, (s * d) / 2, '#9c4a36')
        for (const s of [-1, 1]) put('steel', bar([u, h, (s * d) / 2], [u, h + 1.4, 0], 0.13, 5), 0, 0, 0, '#9c4a36')
    }
    for (const [up, out] of [
        [h, -d / 2],
        [h, d / 2],
        [h + 0.7, -d / 4],
        [h + 0.7, d / 4],
        [h + 1.4, 0],
        [h / 2, -d / 2]
    ])
        put('steel', box(w, 0.16, 0.16), 0, up, out, '#a8563f')
    for (let i = 0; i < w / 1.2; i++) put('matte', box(0.08, h / 2, 0.14), -w / 2 + i * 1.2, h / 4, -d / 2, WOOD)
    put('siding', box(w * 0.45, h, 0.08), -w * 0.27, h / 2, -d / 2 - 0.18, '#d6d3c9')
}

/** What a job keeps beside the pour, on ground from `from` to `to` and back from `z`. */
function supplies(k, from, to, z) {
    const r = dice(17)
    const kinds = [
        (x) => {
            const put = spot(k, x, z - 2)
            put('siding', box(9, 2.7, 2.9), 0, 1.9, 0, '#e9e8e3')
            put('steel', box(9.2, 0.14, 3.1), 0, 3.3, 0, '#c9cbcc')
            for (const u of [-2.9, 2.6]) put('glass', box(1.2, 0.9, 0.06), u, 2.1, 1.47)
            put('matte', box(0.95, 2, 0.07), 0, 1.55, 1.48, '#6a7178')
            for (let i = 0; i < 3; i++) put('matte', box(1.3, 0.18, 0.4), 0, 0.5 - i * 0.2, 1.8 + i * 0.35, WOOD)
            for (const u of [-3.6, -1.2, 1.2, 3.6]) put('dark', box(0.4, 0.5, 2.4), u, 0.25, 0, '#55585b')
        },
        (x) => excavator(k, x, z - 1, -0.5),
        (x) => {
            for (let i = 0; i < 4; i++) {
                const put = spot(k, x - 4 + i * 2.6, z - 1 + (i % 2) * 0.6, 0.06)
                for (let j = 0; j < 4; j++)
                    put('matte', box(1.9, 0.18, 4.4), 0, 0.3 + j * 0.24, 0, j % 2 ? '#b98b53' : WOOD)
                for (const s of [-1.4, 1.4]) put('matte', box(1.9, 0.16, 0.14), 0, 0.1, s, '#8f6f4c')
            }
        },
        (x) => {
            for (let i = 0; i < 2; i++) {
                const put = spot(k, x + i * 1.9, z - 2)
                put('paint', rbox(1.2, 2.2, 1.2, 0.08), 0, 1.15, 0, i ? '#3f7fa6' : '#4c8f63')
                put('paint', rbox(1.3, 0.24, 1.3, 0.1), 0, 2.32, 0, '#e6e7e4')
                put('matte', box(0.85, 1.9, 0.05), 0, 1.05, 0.62, '#dfe3e2')
            }
            const put = spot(k, x + 7, z - 1.4, 0.1)
            for (let i = 0; i < 16; i++)
                put('steel', cyl(0.05, 6, 5).rotateZ(X), 0, 0.3 + (i >> 2) * 0.11, (i % 4) * 0.13 - 0.2, '#7c5342')
            for (const u of [-2, 2]) put('matte', box(0.16, 0.2, 1.1), u, 0.1, 0, WOOD)
        },
        (x) => vehicle(k, [x, -z + 0.5, 4], 6),
        (x) => {
            const put = spot(k, x, z - 2)
            const heap = new THREE.ConeGeometry(1, 1, 26, 5)
            const at = heap.attributes.position
            for (let i = 0; i < at.count; i++)
                at.setX(i, at.getX(i) * (1 + 0.12 * Math.sin(at.getZ(i) * 9 + at.getY(i) * 7)))
            heap.scale(6, 3, 3.6).computeVertexNormals()
            put('grit', heap, 0, 1.45, 0, '#a2875f')
        }
    ]
    let n = 0
    for (let x = from; x < to; x += 13 + r() * 4) kinds[n++ % kinds.length](x)
}

function guardRail(k, from, to, z) {
    const mid = (from + to) / 2
    const put = spot(k, mid, z)
    const rail = profile(
        [
            [-0.06, -0.16],
            [0.05, -0.1],
            [-0.02, 0],
            [0.05, 0.1],
            [-0.06, 0.16],
            [-0.09, 0]
        ],
        to - from,
        0.005
    )
    put('metal', rail.rotateY(X), 0, 0.62, 0, '#c6cbce')
    for (let x = from; x < to; x += 3.8) put('matte', box(0.16, 0.9, 0.18), x - mid, 0.42, -0.14, '#7d6a53')
}

function sign(k, x, z, make) {
    const put = spot(k, x, z)
    put('steel', box(0.09, 3, 0.07), 0, 1.5, 0, '#9ba1a5')
    if (make === 'work') {
        put('paint', box(1.25, 1.25, 0.05).rotateZ(Math.PI / 4), 0, 3, 0.06, ORANGE)
        put('dark', box(0.62, 0.12, 0.03), 0, 3.05, 0.1, DARK)
        put('dark', box(0.46, 0.12, 0.03), 0, 2.82, 0.1, DARK)
    } else {
        put('paint', box(0.95, 1.2, 0.05), 0, 2.9, 0.06, '#f4f4f1')
        put('dark', box(0.62, 0.1, 0.03), 0, 3.28, 0.1, DARK)
        for (const u of [-0.17, 0.17]) put('dark', box(0.2, 0.44, 0.03), u, 2.78, 0.1, DARK)
    }
}

function cone(k, x, z) {
    const put = spot(k, x, z)
    put('dark', box(0.5, 0.06, 0.5), 0, 0.03, 0, '#33363a')
    put('paint', cyl(0.19, 0.78, 12, 0.04), 0, 0.44, 0, ORANGE)
    put('paint', cyl(0.135, 0.16, 12, 0.1), 0, 0.52, 0, '#f6f6f2')
}

/** Everything beside the road and round the job, as one mesh for each material. `w` is the road's width, `edge` where the
 *  job starts, `deep` how far across the road is, and `pour` the slab's `[left, right, z]`. */
export function roadside({ deep, edge, pour, w }, materials) {
    const k = new Kit()
    const far = -deep / 2
    const left = -w / 2 - 60
    const right = w / 2 + 60
    guardRail(k, left, edge - 5, far - 2)
    let last = null
    for (let x = left + 9, n = 0; x < right; x += 38, n++) {
        const at = [x, -(far - 13), 90]
        streetPole(k, [x, at[1], 0], 9.5, n % 3 === 1)
        const ends = [-1.05, 0, 1.05].map((s) => [x, at[1] - s, 9.2])
        if (last)
            wires(
                k,
                ends.map((end, i) => [last[i], end])
            )
        last = ends
    }
    sign(k, edge - 9, far - 3.6, 'work')
    sign(k, edge - 52, far - 3.6, 'speed')
    for (let z = far + 1; z < deep / 2; z += 5.6)
        if (Math.abs(z - far - 27) > 4 && Math.abs(z - far - 17) > 3 && Math.abs(z - far - 7) > 4) cone(k, edge + 1, z)
    const [from, to, z] = pour
    for (const s of [-1, 1]) {
        cone(k, from - 2, z + s * 3.4)
        cone(k, to + 2, z + s * 3.4)
    }
    // Stakes that hold the forms, and the screed laid by
    for (let x = from + 1; x < to; x += 1.9)
        for (const s of [-1, 1]) spot(k, x, z + s * 2.62)('matte', box(0.07, 0.95, 0.07), 0, 0.42, 0, WOOD)
    supplies(k, edge + 7, right, far - 5)
    frame(k, edge + 44, far - 27, 30, 15, 6.5)
    const group = new THREE.Group()
    for (const [name, shape] of Object.entries(k.done())) {
        const mesh = new THREE.Mesh(shape, materials[name])
        mesh.castShadow = mesh.receiveShadow = true
        group.add(mesh)
    }
    return group
}
