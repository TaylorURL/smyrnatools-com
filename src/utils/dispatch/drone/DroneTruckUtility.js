import * as THREE from 'three'

import { bar, box, cyl, Kit, profile, rbox } from './DroneShapeUtility'

const WHITE = '#f6f6f3',
    DARK = '#23262a',
    RUBBER = '#17191b',
    STEEL = '#d5d8db',
    RED = '#b3131f'
const X = Math.PI / 2
/** Where each decal sits on the sheet `decals` draws: [u0, v0, u1, v1]. */
const SHEET = { door: [0, 0.5, 0.5, 1], hood: [0.5, 0.5, 1, 1], stripes: [0, 0, 1, 0.25] }
function decal(name, w, h) {
    const g = new THREE.PlaneGeometry(w, h),
        [u0, v0, u1, v1] = SHEET[name],
        uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i))
    return g
}

/** The small things a mixer carries: hoses, lamps, wipers, handles, rollers, rams, a ladder and a seat with a wheel. */
function fittings(k) {
    for (const z of [-1, 1]) {
        // Drum rollers and their stand, air chambers over each axle, and brake hoses
        k.add('steel', cyl(0.17, 0.3, 14), { at: [1.12, 3.62, z * 0.72], color: '#8b9095', rot: [X, 0, 0] })
        k.add('paint', box(0.5, 0.5, 0.36), { at: [1.12, 3.24, z * 0.72], color: WHITE })
        for (const x of [-1.35, -2.5, -3.6]) {
            k.add('dark', cyl(0.15, 0.22, 10), { at: [x + 0.35, 1.05, z * 0.56], color: '#2b2e32', rot: [0, 0, X] })
            k.add('dark', bar([x, 0.55, 0], [x, 0.55, z * 0.9], 0.09, 8), { color: '#33373b' })
        }
        k.add('dark', bar([2.3, 0.66, 0], [2.3, 0.66, z * 0.95], 0.1, 8), { color: '#33373b' })
        // Tank straps, a filler cap and a step plate
        for (const x of [-0.1, 0.34])
            k.add('metal', new THREE.TorusGeometry(0.456, 0.02, 5, 26), {
                at: [x, 1.02, z * 0.95],
                color: STEEL,
                rot: [0, X, 0]
            })
        k.add('metal', cyl(0.09, 0.08, 10), { at: [0.12, 1.5, z * 1.05], color: STEEL })
        // Door seam, handle, grab bar, marker lamps and a wiper
        for (const x of [1.44, 2.54])
            k.add('dark', box(0.018, 1.5, 0.014), { at: [x, 2.52, z * 0.856], color: '#9ea2a5' })
        k.add('dark', rbox(0.2, 0.05, 0.05, 0.02), { at: [1.62, 2.36, z * 0.88], color: DARK })
        k.add('metal', bar([2.66, 2, z * 0.9], [2.66, 3, z * 0.9], 0.02, 6), { color: STEEL })
        k.add('dark', bar([3.37, 2.5, z * 0.12], [3.37, 3.1, z * 0.46], 0.016, 5), { color: '#101214' })
        k.add('light', box(0.1, 0.06, 0.14), { at: [3.3, 3.52, z * 0.66], color: '#ffae3a' })
        for (const x of [-4.4, -2.2])
            k.add('light', box(0.12, 0.08, 0.03), { at: [x, 1.52, z * 1.25], color: '#ffae3a' })
        // Chute rams and the hose down from the mouth
        k.add('metal', bar([3.3, 2.2, z * 0.3], [4.1, 3.35, z * 0.28], 0.035, 8), { color: STEEL })
        k.add('dark', bar([0.7, 3.1, z * 1.06], [2.9, 4.5, z * 1.02], 0.028, 6), { color: '#22262a' })
        // Mirrors low on the nose, and mud flaps ahead of the back wheels
        k.add('dark', rbox(0.06, 0.2, 0.2, 0.03), { at: [3.62, 2.35, z * 1.16], color: DARK })
        k.add('dark', box(0.04, 0.55, 0.56), { at: [-0.72, 0.9, z * 0.9], color: RUBBER })
        k.add('light', cyl(0.1, 0.05, 14), { at: [4.07, 1.18, z * 0.72], color: '#fff6dd', rot: [0, 0, X] })
        k.add('paint', rbox(0.7, 0.5, 0.42, 0.05), { at: [-0.5, 1.55, z * 0.95], color: '#e9e9e5' })
    }
    for (const z of [-0.3, 0, 0.3]) k.add('light', box(0.08, 0.06, 0.13), { at: [3.3, 3.53, z], color: '#ffae3a' })
    // Ladder up the back of the cab to the drum's mouth, and the operator's seat and wheel behind the glass
    for (const z of [0.98, 1.3]) k.add('metal', bar([1.28, 1.3, z], [2.9, 4, z], 0.024, 6), { color: STEEL })
    for (let i = 0; i < 8; i++) {
        const t = (i + 0.5) / 8
        k.add('metal', bar([1.28 + 1.62 * t, 1.3 + 2.7 * t, 0.98], [1.28 + 1.62 * t, 1.3 + 2.7 * t, 1.3], 0.02, 6), {
            color: STEEL
        })
    }
    k.add('matte', new THREE.SphereGeometry(0.16, 12, 9), { at: [2.35, 3, 0], color: '#c99873' })
    k.add('matte', rbox(0.36, 0.5, 0.5, 0.1), { at: [2.25, 2.6, 0], color: '#d8e23a' })
    // Engine hood vents, hinges and lifting eyes
    for (const z of [-1, 1]) {
        for (let i = 0; i < 5; i++)
            k.add('dark', box(0.34, 0.03, 0.02), { at: [-3.42, 2.1 + i * 0.13, z * 1.125], color: '#5a0a11' })
        k.add('metal', cyl(0.05, 0.14, 8), { at: [-4.1, 3.56, z * 0.7], color: STEEL })
    }
}

const LOW = 1.7,
    SQUEEZE = 0.62
/** The SRM mixer: unloads over the front, one seat cab, white and starred drum, red engine hood at the back. Nose along
 *  +x, about 11 long. */
export function truckParts() {
    const k = new Kit()
    // Frame, and the white skirts over the back wheels
    for (const z of [-0.5, 0.5]) k.add('paint', box(8.6, 0.3, 0.16), { at: [-0.9, 1.32, z], color: WHITE })
    for (const z of [-1, 1]) {
        k.add(
            'paint',
            profile(
                [
                    [-5.15, 1.1],
                    [-4.85, 1.72],
                    [-0.95, 1.86],
                    [-0.5, 1.1],
                    [-0.66, 1.1],
                    [-1.04, 1.72],
                    [-4.78, 1.6],
                    [-4.98, 1.1]
                ],
                0.66,
                0.02
            ),
            { at: [0, 0, z * 0.9], color: WHITE }
        )
        k.add('dark', box(0.05, 0.6, 0.6), { at: [-5.1, 0.85, z * 0.9], color: RUBBER })
        // Front fender
        k.add(
            'paint',
            profile(
                [
                    [1.05, 0.95],
                    [1.42, 1.72],
                    [3.2, 1.72],
                    [3.5, 1.2],
                    [3.3, 1.2],
                    [3.05, 1.55],
                    [1.55, 1.55],
                    [1.25, 0.95]
                ],
                0.7,
                0.02
            ),
            { at: [0, 0, z * 0.93], color: WHITE }
        )
        // Fuel tank, air tanks and the big water tank
        k.add('paint', cyl(0.45, 1.5, 22), { at: [0.12, 1.02, z * 0.95], color: WHITE, rot: [0, 0, X] })
        for (const x of [-0.32, 0.55])
            k.add('dark', cyl(0.46, 0.035, 22), { at: [x, 1.02, z * 0.95], color: '#b9bcc0', rot: [0, 0, X] })
    }
    const pod = new THREE.CapsuleGeometry(0.47, 0.5, 6, 18)
    for (const z of [-1, 1]) k.add('paint', pod, { at: [0.25, 2.18, z * 0.82], color: WHITE, rot: [0, 0, X] })
    for (const [x, y, r] of [
        [-0.62, 2.1, 0.19],
        [-0.45, 1.86, 0.17]
    ])
        for (const z of [-1, 1])
            k.add('paint', new THREE.CapsuleGeometry(r, 0.35, 4, 12), {
                at: [x, y, z * 0.95],
                color: WHITE,
                rot: [0, 0, X]
            })
    // Cab, one seat, with the door, glass and mirrors
    k.add('paint', rbox(2.05, 1.72, 1.7, 0.1, 3), { at: [2.3, 2.56, 0], color: WHITE })
    k.add('paint', rbox(2.2, 0.1, 1.84, 0.05), { at: [2.32, 3.44, 0], color: WHITE })
    k.add('glass', rbox(0.06, 0.95, 1.46, 0.03), { at: [3.32, 2.88, 0] })
    for (const z of [-1, 1]) {
        k.add('glass', rbox(0.92, 0.72, 0.05, 0.03), { at: [1.98, 2.95, z * 0.84] })
        k.add('glass', rbox(0.5, 0.92, 0.05, 0.03), { at: [2.86, 2.86, z * 0.84] })
        k.add('dark', box(1.02, 0.03, 0.02), { at: [1.98, 2.5, z * 0.86], color: '#aeb2b6' })
        k.add('dark', rbox(0.08, 0.5, 0.22, 0.03), { at: [3.1, 2.95, z * 1.24], color: DARK })
        k.add('dark', bar([3.1, 3.2, z * 0.84], [3.1, 3.2, z * 1.24], 0.025), { color: DARK })
        k.add('decal', decal('door', 1.25, 0.56), {
            at: [2.02, 2.16, z * 0.875],
            rot: [0, z > 0 ? 0 : Math.PI, 0],
            uv: true
        })
    }
    // Exhaust, beacon, hoses, grab rails and steps
    for (const z of [-1, 1]) {
        for (let i = 0; i < 3; i++)
            k.add('dark', box(0.5, 0.05, 0.28), { at: [1.22, 0.62 + i * 0.36, z * 1.12], color: '#8f9499' })
        k.add('metal', bar([1.3, 1.9, z * 0.9], [1.3, 3.3, z * 0.9], 0.025), { color: STEEL })
        k.add('dark', bar([-2.6, 1.55, z * 0.62], [0.5, 1.6, z * 0.66], 0.035), { color: '#1f2225' })
    }
    k.add('metal', bar([-3.2, 2.9, 0.95], [-3.2, 4.3, 0.95], 0.09, 10), { color: STEEL })
    k.add('light', cyl(0.11, 0.2, 10), { at: [1.6, 3.58, 0.55], color: '#ffa51f' })
    k.add('glass', rbox(0.5, 0.3, 0.3, 0.05), { at: [0.25, 2.2, 1.29] })
    // Striped bumper and its lamps
    k.add(
        'paint',
        profile(
            [
                [3.12, 0.95],
                [4.0, 1.05],
                [4.0, 1.62],
                [3.12, 1.78]
            ],
            2.35,
            0.04
        ),
        { color: RED }
    )
    k.add('decal', decal('stripes', 2.3, 0.56), { at: [4.05, 1.34, 0], rot: [0, X, 0], uv: true })
    for (const z of [-1, 1]) {
        k.add('decal', decal('stripes', 0.86, 0.56), {
            at: [3.57, 1.34, z * 1.186],
            rot: [0, z > 0 ? 0 : Math.PI, 0],
            uv: true
        })
        k.add('light', rbox(0.06, 0.16, 0.22, 0.03), { at: [4.08, 1.68, z * 0.95], color: '#fff6dd' })
        k.add('light', box(0.16, 0.16, 0.05), { at: [3.02, 1.6, z * 1.27], color: '#ffb454' })
    }
    // Drum stand, catwalk and rails over the cab
    for (const z of [-1, 1]) {
        k.add('paint', box(0.16, 3.3, 0.16), { at: [2.95, 3.35, z * 0.92], color: WHITE })
        k.add('paint', box(0.12, 0.9, 0.12), { at: [3.86, 4.3, z * 0.98], color: WHITE })
        k.add('paint', bar([2.95, 4.35, z * 0.92], [0.62, 2.85, z * 0.98], 0.1), { color: WHITE })
        k.add('paint', bar([0.62, 2.9, z * 0.98], [0.62, 1.6, z * 0.9], 0.13), { color: WHITE })
        k.add('paint', rbox(0.9, 0.42, 0.42, 0.08), { at: [0.75, 2.78, z * 0.9], color: WHITE })
        for (const y of [4.55, 5.0]) k.add('paint', bar([2.95, y, z * 1.0], [4.35, y, z * 1.0], 0.03), { color: WHITE })
        k.add('paint', bar([4.35, 3.8, z * 1.0], [4.35, 5.0, z * 1.0], 0.03), { color: WHITE })
        k.add('paint', rbox(1.5, 0.08, 0.5, 0.03), { at: [3.62, 3.82, z * 0.78], color: '#e3e4e4' })
        k.add('dark', bar([3.5, 1.7, z * 0.5], [4.55, 3.55, z * 0.34], 0.06), { color: '#8f9499' })
    }
    k.add('paint', box(0.16, 0.16, 2.0), { at: [2.95, 5.02, 0], color: WHITE })
    // Red hopper at the drum's mouth, then the white chute hanging off the front
    const hop = new THREE.CylinderGeometry(0.78, 0.5, 0.9, 18, 1, true)
    k.add('paint', hop, { at: [3.72, 5.08, 0], color: RED, rot: [0, 0, -0.35] })
    k.add('dark', cyl(0.5, 0.06, 18), { at: [3.62, 4.74, 0], color: '#3a0d10', rot: [0, 0, -0.35] })
    k.add('paint', rbox(1.15, 0.8, 1.3, 0.12), { at: [3.75, 4.3, 0], color: WHITE })
    // The chute, in two lengths that swing: folded to drive, let down to pour
    const trough = (len) =>
        new THREE.CylinderGeometry(0.44, 0.4, len, 24, 1, true, 0, Math.PI * 1.1)
            .rotateY(-Math.PI * 0.05)
            .rotateZ(-X)
            .translate(len / 2, 0, 0)
    const main = new Kit(),
        flip = new Kit()
    main.add('paint', trough(2.1), { color: '#fbfbf9' }).add(
        'dark',
        new THREE.TorusGeometry(0.44, 0.035, 6, 18, Math.PI * 1.1).rotateZ(-Math.PI * 1.05).rotateY(X),
        { at: [2.06, 0, 0], color: '#a9adb1' }
    )
    flip.add('paint', trough(1.9), { color: '#fbfbf9' }).add(
        'dark',
        new THREE.TorusGeometry(0.42, 0.03, 6, 18, Math.PI * 1.1).rotateZ(-Math.PI * 1.05).rotateY(X),
        { at: [1.88, 0, 0], color: '#a9adb1' }
    )
    // Red engine hood at the back, open toward the drum
    k.add(
        'paint',
        profile(
            [
                [-5.5, 1.75],
                [-4.5, 3.6],
                [-3.35, 3.5],
                [-2.98, 1.85]
            ],
            2.2,
            0.08
        ),
        { color: RED }
    )
    k.add('dark', rbox(0.2, 1.2, 1.7, 0.05), { at: [-3.04, 2.6, 0], color: '#141517', rot: [0, 0, 0.2] })
    for (const z of [-1, 1])
        k.add('decal', decal('hood', 2.3, 1.72), {
            at: [-4.24, 2.66, z * 1.112],
            rot: [0, z > 0 ? 0 : Math.PI, 0],
            uv: true
        })
    for (let i = 0; i < 6; i++)
        k.add('dark', box(0.04, 0.05, 1.5), {
            at: [-5.28 + i * 0.13, 2.35 + i * 0.235, 0],
            color: '#5a0a11',
            rot: [0, 0, 0.5]
        })
    for (const z of [-1, 1]) k.add('light', box(0.06, 0.14, 0.3), { at: [-5.58, 1.78, z * 0.85], color: '#e02424' })
    k.add('metal', box(0.3, 0.24, 2.0), { at: [-5.42, 1.48, 0], color: STEEL })

    // Drum along its own axis, mouth at +x. The paint is a picture wrapped round it, so it turns with it.
    const R = [
        [-2.95, 0.03],
        [-2.9, 0.42],
        [-2.72, 0.74],
        [-2.3, 1.0],
        [-1.6, 1.2],
        [-0.9, 1.26],
        [0.0, 1.16],
        [0.95, 0.97],
        [1.9, 0.8],
        [3.1, 0.62],
        [3.42, 0.58]
    ]
    const pts = new THREE.SplineCurve(R.map(([x, r]) => new THREE.Vector2(r, x))).getPoints(32)
    const drum = new THREE.LatheGeometry(pts, 44),
        uv = drum.attributes.uv,
        pos = drum.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setY(i, (pos.getY(i) + 2.95) / 6.37)
    const d = new Kit()
    d.add('skin', drum, { rot: [0, 0, -X], uv: true })
    d.add('metal', new THREE.TorusGeometry(0.985, 0.06, 8, 40), { at: [0.95, 0, 0], color: '#6d7176', rot: [0, X, 0] })

    for (const [x, r] of [
        [-1.6, 1.205],
        [0, 1.165],
        [1.9, 0.805]
    ])
        d.add('paint', new THREE.TorusGeometry(r, 0.014, 3, 40), { at: [x, 0, 0], color: '#c9cac8', rot: [0, X, 0] })
    d.add('dark', new THREE.TorusGeometry(0.58, 0.035, 8, 32), { at: [3.42, 0, 0], color: '#3a3d41', rot: [0, X, 0] })
    d.add('steel', cyl(0.3, 0.34, 18), { at: [-3.02, 0, 0], color: '#8b9095', rot: [0, 0, X] })

    // One wheel, axle along z
    const w = new Kit()
    const tire = new THREE.LatheGeometry(
        [
            [0.3, -0.2],
            [0.47, -0.22],
            [0.53, -0.16],
            [0.545, 0],
            [0.53, 0.16],
            [0.47, 0.22],
            [0.3, 0.2]
        ].map(([r, y]) => new THREE.Vector2(r, y)),
        22
    )
    for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7
        w.add('dark', box(0.06, 0.02, 0.36), {
            at: [Math.cos(a) * 0.545, Math.sin(a) * 0.545, 0],
            color: '#0f1011',
            rot: [0, 0, a + X]
        })
    }
    w.add('dark', tire, { color: RUBBER, rot: [X, 0, 0] })
    w.add('metal', cyl(0.32, 0.26, 20), { color: '#e6e8ea', rot: [X, 0, 0] })
    for (const s of [-1, 1]) {
        w.add('metal', cyl(0.13, 0.1, 10), { at: [0, 0, s * 0.16], color: '#a7abb0', rot: [X, 0, 0] })
        for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3
            w.add('dark', box(0.07, 0.07, 0.03), {
                at: [Math.cos(a) * 0.22, Math.sin(a) * 0.22, s * 0.13],
                color: '#3a3e43'
            })
        }
    }
    // The upper works were drawn tall; bring them down to a real mixer's height
    const small = new Kit()
    fittings(small)
    const body = k.done()
    const extras = small.done()
    for (const g of [...Object.values(body), ...Object.values(extras)]) {
        const at = g.attributes.position
        for (let i = 0; i < at.count; i++) if (at.getY(i) > LOW) at.setY(i, LOW + (at.getY(i) - LOW) * SQUEEZE)
    }
    return { body, drum: d.done(), extras, flip: flip.done(), main: main.done(), wheel: w.done() }
}
/** Where the chute hangs, and how far it is swung: [main, flip] in radians while driving and while pouring. */
export const CHUTE = { at: [3.45, 2.82, 0], drive: [-0.06, 1.95], len: 2.05, pour: [-0.5, -0.12] }
export const DRUM_AT = [0.2, 2.84, 0],
    DRUM_TILT = 0.335
/** [x, side, size]: one big axle under the cab and four at the back, the last one lifted. */
export const WHEELS = [
    [2.3, 1.0, 1.22],
    [-1.35, 0.95, 1],
    [-2.5, 0.95, 1],
    [-3.6, 0.95, 1],
    [-4.62, 0.95, 0.88, 0.16]
].flatMap(([x, z, s, up = 0]) => [
    [x, z, s, up],
    [x, -z, s, up]
])

/** Someone on the ground in a hard hat and vest. */
export function personParts() {
    const k = new Kit()
    for (const z of [-0.13, 0.13]) {
        k.add('matte', cyl(0.1, 0.85, 7), { at: [0, 0.43, z], color: '#2f3a4c' })
        k.add('matte', cyl(0.07, 0.75, 6), { at: [0.2, 1.2, z * 2.2], color: '#d8e23a', rot: [0, 0, 1.0] })
    }
    k.add('matte', box(0.32, 0.68, 0.48), { at: [0, 1.18, 0], color: '#d8e23a' })
    k.add('matte', box(0.34, 0.07, 0.5), { at: [0, 1.2, 0], color: '#f08a24' })
    k.add('matte', new THREE.SphereGeometry(0.15, 10, 8), { at: [0, 1.68, 0], color: '#c99873' })
    k.add('matte', new THREE.SphereGeometry(0.19, 10, 6, 0, 7, 0, X), { at: [0, 1.72, 0], color: '#ffffff' })
    k.add('matte', cyl(0.025, 1.9, 5), { at: [0.75, 0.85, 0], color: '#8a6a45', rot: [0, 0, 0.75] })
    return k.done()
}
