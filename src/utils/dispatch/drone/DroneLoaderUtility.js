import * as THREE from 'three'

import { rigsOf } from './DroneBatchPlantUtility'
import { turn } from './DroneCameraUtility'
import { yardOf } from './DroneGroundUtility'
import { step } from './DronePlanUtility'
import { along, drive, leg, openAt } from './DroneRouteUtility'
import { bar, box, cyl, Kit, profile, rbox } from './DroneShapeUtility'

const R = Math.PI / 180,
    X = Math.PI / 2
const YELLOW = '#dca41c',
    DARK = '#2b2e31'
/** Where the arms hang and how long they are, and where the bucket hangs off their end. */
const ARM_AT = [0.75, 2.15, 0]
const ARM = 2.75
/** How the arms and the bucket sit, in radians: rolling, digging, curled full, held high, and tipped out. */
const POSE = {
    carry: [-0.42, 0.72],
    curl: [-0.3, 0.95],
    dig: [-0.66, 0.66],
    high: [0.92, -0.2],
    tip: [0.95, -1.75]
}
/** From a loader's middle to the lip of its bucket, in metres. */
const REACH = 4
/** A pile farther than this from the hoppers is left alone. */
const FAR = 95
/** The sharpest it bends, in radians for each metre it rolls. */
const TURN_PER_M = 0.55
const SPEED = { back: 2.6, load: 1.9, yard: 4.4 }

/** A wheel loader nose along +x: what rides on its wheels, its arms and its bucket, each round its own hinge. */
function loaderParts() {
    const body = new Kit(),
        arms = new Kit(),
        bucket = new Kit()
    for (const u of [-1.7, 1.7])
        for (const s of [-1, 1]) {
            body.add('dark', cyl(0.84, 0.62, 24), { at: [u, 0.84, s * 1.1], color: '#1d1f21', rot: [X, 0, 0] })
            body.add('dark', cyl(0.62, 0.66, 20), { at: [u, 0.84, s * 1.1], color: '#2a2c2f', rot: [X, 0, 0] })
            body.add('paint', cyl(0.42, 0.7, 18), { at: [u, 0.84, s * 1.1], color: YELLOW, rot: [X, 0, 0] })
            body.add('steel', cyl(0.14, 0.76, 10), { at: [u, 0.84, s * 1.1], color: DARK, rot: [X, 0, 0] })
            for (let i = 0; i < 16; i++) {
                const a = (i * Math.PI) / 8
                body.add('dark', box(0.13, 0.09, 0.6), {
                    at: [u + Math.cos(a) * 0.85, 0.84 + Math.sin(a) * 0.85, s * 1.1],
                    color: '#151617',
                    rot: [0, 0, a + X]
                })
            }
            body.add(
                'paint',
                profile(
                    [
                        [u - 0.95, 1.5],
                        [u - 0.7, 1.85],
                        [u + 0.7, 1.85],
                        [u + 0.95, 1.5],
                        [u + 0.7, 1.72],
                        [u - 0.7, 1.72]
                    ],
                    0.6,
                    0.02
                ),
                { at: [0, 0, s * 1.05], color: YELLOW }
            )
        }
    // Engine cover with its grille, the heavy back end, and the joint in the middle
    body.add(
        'paint',
        profile(
            [
                [-3.3, 1.05],
                [-0.95, 1.05],
                [-0.95, 2.35],
                [-2.6, 2.3],
                [-3.25, 1.95]
            ],
            1.5,
            0.1
        ),
        { color: YELLOW }
    )
    body.add('dark', rbox(0.3, 0.85, 1.9, 0.08), { at: [-3.35, 1.05, 0], color: DARK })
    for (let i = 0; i < 5; i++)
        body.add('dark', box(0.05, 0.05, 1.1), { at: [-3.26 + i * 0.03, 1.5 + i * 0.13, 0], color: DARK })
    for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++)
            body.add('dark', box(0.9, 0.05, 0.04), { at: [-2, 1.6 + i * 0.14, s * 0.76], color: DARK })
        body.add('light', box(0.05, 0.16, 0.26), { at: [-3.5, 1.35, s * 0.72], color: '#b3201f' })
        body.add('light', box(0.08, 0.17, 0.26), { at: [1.35, 2.55, s * 0.72], color: '#fff6dd' })
        body.add('steel', bar([-0.9, 0.7, s * 0.95], [-0.9, 2.2, s * 0.95], 0.03), { color: YELLOW })
        for (const y of [0.75, 1.15, 1.55])
            body.add('steel', box(0.5, 0.05, 0.28), { at: [-0.5, y, s * 1], color: DARK })
    }
    body.add(
        'paint',
        profile(
            [
                [-0.4, 0.75],
                [1.7, 0.75],
                [1.75, 1.35],
                [1.1, 2.45],
                [0.4, 2.45],
                [-0.3, 1.3]
            ],
            0.9,
            0.06
        ),
        { color: YELLOW }
    )
    body.add('steel', cyl(0.22, 1.2, 12), { at: [-0.55, 1.1, 0], color: DARK })
    // Cab: posts, glass all round, a roof with lamps and a beacon
    body.add('dark', rbox(1.45, 0.75, 1.5, 0.06), { at: [-0.45, 2.1, 0], color: '#3a3d40' })
    body.add(
        'glass',
        profile(
            [
                [-1.1, 2.4],
                [0.24, 2.4],
                [0.1, 3.55],
                [-1.05, 3.55]
            ],
            1.4,
            0.03
        )
    )
    for (const u of [-1.1, 0.2])
        for (const s of [-1, 1])
            body.add('dark', bar([u, 2.35, s * 0.72], [u > 0 ? 0.08 : u + 0.04, 3.6, s * 0.72], 0.055, 6), {
                color: DARK
            })
    body.add('paint', rbox(1.6, 0.14, 1.65, 0.06), { at: [-0.48, 3.64, 0], color: '#f0efe9' })
    body.add('light', cyl(0.1, 0.2, 10), { at: [-0.95, 3.8, 0.4], color: '#ff9d1c' })
    body.add('metal', bar([-2.1, 2.3, 0.45], [-2.1, 3.25, 0.45], 0.07, 10), { color: '#8d9297' })

    for (const s of [-0.62, 0.62]) {
        arms.add(
            'paint',
            profile(
                [
                    [-0.1, -0.16],
                    [1.3, -0.04],
                    [ARM, -0.2],
                    [ARM, 0.16],
                    [1.35, 0.42],
                    [-0.1, 0.2]
                ],
                0.16,
                0.02
            ),
            { at: [0, 0, s], color: YELLOW }
        )
        arms.add('metal', bar([0.1, -0.75, s * 0.7], [1.5, 0.05, s * 0.8], 0.07), { color: '#d5d8da' })
    }
    arms.add('paint', box(0.3, 0.3, 1.3), { at: [1.45, 0.1, 0], color: YELLOW })
    arms.add('steel', bar([0.3, 0.75, 0], [ARM - 0.1, 0.55, 0], 0.08), { color: DARK })

    // The bucket hangs from its back, open forward and up
    const scoop = [
        [0, -0.45],
        [1.35, -0.55],
        [1.38, -0.5],
        [0.3, -0.38],
        [0.06, 0.1],
        [0.28, 0.72],
        [0.62, 0.86],
        [0.58, 0.92],
        [0.2, 0.8],
        [-0.06, 0.15]
    ]
    bucket.add('dark', profile(scoop, 3, 0.01), { color: '#8b8470' })
    for (const s of [-1, 1])
        bucket.add(
            'dark',
            profile(
                [
                    [0, -0.45],
                    [1.3, -0.53],
                    [0.72, 0.84],
                    [0.24, 0.76],
                    [-0.02, 0.15]
                ],
                0.06,
                0.01
            ),
            { at: [0, 0, s * 1.48], color: '#8b8470' }
        )
    for (let i = -4; i <= 4; i++)
        bucket.add('steel', box(0.26, 0.06, 0.12), { at: [1.45, -0.54, i * 0.35], color: '#b9bcbd' })
    const heap = new THREE.SphereGeometry(0.72, 16, 8, 0, 7, 0, X).scale(0.85, 0.85, 1.95)
    return { arms: arms.done(), body: body.done(), bucket: bucket.done(), heap }
}

let shapes
/** How high a ramp is under a point, and 0 off it. */
function rise(ramp, x, y) {
    if (!ramp) return 0
    const [rx, ry, deg, len, wide, h] = ramp
    const [u, v] = [x - rx, y - ry]
    const t = (u * Math.cos(deg * R) + v * Math.sin(deg * R)) / len
    const side = Math.abs(-u * Math.sin(deg * R) + v * Math.cos(deg * R))
    if (t < -0.12 || t > 1 || side > wide / 2) return 0
    return h * Math.min(1, (1 - t) / 0.78)
}

/** Where a loader works in one yard: the piles it can dig, each with where it stands to, and where it tips. Places are in
 *  the yard's own metres with a heading in degrees. */
function workOf(code) {
    const Y = yardOf(code)
    const of = (kind) => rigsOf(Y, kind)
    const ahead = ([x, y, deg], d) => [x + Math.cos(deg * R) * d, y + Math.sin(deg * R) * d, deg]
    const feed = of('feed')[0]
    if (!feed) return null
    const [fx, fy, flen, fdeep, fdeg] = feed
    const ramp = of('ramp').sort((a, b) => Math.hypot(a[0] - fx, a[1] - fy) - Math.hypot(b[0] - fx, b[1] - fy))[0]
    const far = ([x, y]) => Math.hypot(x - fx, y - fy)
    // Not broken concrete, and not a heap its ramp is built over
    const buried = ([px, py, rx, ry]) => ramp && Math.hypot((rampAt[0] - px) / rx, (rampAt[1] - py) / ry) < 1
    const rampAt = ramp && ahead(ramp, ramp[3] / 2)
    const piles = (Y.pile || [])
        .filter((pile) => pile[7] !== 2 && far(pile) < FAR && !buried(pile))
        .sort((a, b) => far(a) - far(b))
        .slice(0, 3)
    if (!piles.length) return null
    const all = piles.map(([x, y, rx, ry, , color, deg = 0, kind]) => {
        let at
        if (kind === 1) at = ahead([x, y, deg + 90], -ry * 0.62 - REACH + 1.2)
        else {
            const way = Math.atan2(fy - y, fx - x)
            const u = Math.cos(way - deg * R) / rx
            const v = Math.sin(way - deg * R) / ry
            const edge = 1 / Math.hypot(u, v)
            at = ahead([x, y, way / R + 180], -(edge * 0.86 + REACH - 1.6))
        }
        return { at, color, from: ahead(at, -7.5) }
    })
    const clear = all.filter(({ from }) => openAt(code, from))
    const digs = clear.length ? clear : all.slice(0, 1)
    let tip
    if (ramp) {
        const [rx, ry, deg, len] = ramp
        const up = [rx, ry, deg + 180]
        tip = { at: ahead(up, -(REACH - 0.9)), from: ahead(up, -len - 7) }
    } else {
        const sides = [0, 90, 180, 270].map((turned) => {
            const reach = (turned % 180 ? fdeep : flen) / 2 + REACH - 0.7
            const at = ahead([fx, fy, fdeg + turned], -reach)
            return { at, from: ahead(at, -7) }
        })
        const room = ({ at, from }) => [from, ahead(at, -2)].filter((p) => openAt(code, p)).length * 100
        const near = ({ from }) => Math.hypot(from[0] - digs[0].from[0], from[1] - digs[0].from[1])
        tip = sides.sort((a, b) => room(b) - near(b) - room(a) + near(a))[0]
    }
    const rest = of('loader')[0] || tip.from
    return { digs, ramp, rest, tip }
}

/** One yard's front end loader. While a truck loads it feeds the plant: in to a pile, back, across to the hoppers, up,
 *  tip, back again. With nothing loading it goes back to where it is parked. */
export class Loader {
    queue = []
    pose = [...POSE.carry]
    full = 0
    trips = 0
    wait = 0
    run = 0
    constructor(code, plan, materials) {
        this.work = workOf(code)
        if (!this.work) return
        Object.assign(this, { code, plan })
        shapes ||= loaderParts()
        this.group = new THREE.Group()
        this.group.userData.shared = true
        const hang = (parent, parts) =>
            Object.entries(parts).forEach(([name, shape]) => {
                const mesh = new THREE.Mesh(shape, materials[name])
                mesh.castShadow = mesh.receiveShadow = true
                parent.add(mesh)
            })
        this.arms = new THREE.Group()
        this.bucket = new THREE.Group()
        this.arms.position.set(...ARM_AT)
        this.bucket.position.set(ARM, -0.05, 0)
        this.heap = new THREE.Mesh(shapes.heap, materials.grit.clone())
        this.heap.material.onBeforeCompile = materials.grit.onBeforeCompile
        this.heap.material.customProgramCacheKey = materials.grit.customProgramCacheKey
        this.heap.material.vertexColors = false
        this.heap.position.set(0.55, -0.1, 0)
        this.bucket.add(this.heap)
        this.arms.add(this.bucket)
        this.group.add(this.arms)
        hang(this.group, shapes.body)
        hang(this.arms, shapes.arms)
        hang(this.bucket, shapes.bucket)
        this.at = this.place(this.work.rest)
        this.stand()
    }

    /** A spot of the yard in the model's metres, its heading as the trucks' are. */
    place([x, y, deg]) {
        return { ...this.plan.P(x, y), a: -deg * R }
    }

    /** The legs across the yard to a spot, arriving the way it was going, to swing round on its own way in. */
    over(from, to, standing) {
        return drive(this.code, this.plan, from, { ...to, a: Math.atan2(to.z - from.z, to.x - from.x) }, standing)
    }

    /** Queues one trip: pile to hoppers. */
    trip(standing) {
        const { digs, tip } = this.work
        const dig = digs[this.trips++ % digs.length]
        const [near, pile, foot, top] = [dig.from, dig.at, tip.from, tip.at].map((spot) => this.place(spot))
        const go = (legs, speed, pose) => legs.forEach((one) => this.queue.push({ leg: { ...one, speed }, pose }))
        const over = (from, to) => this.over(from, to, standing)
        go(over(this.at, near), SPEED.yard, 'carry')
        go([leg([near, pile])], SPEED.load, 'dig')
        this.queue.push({ color: dig.color, fill: 1, pose: 'curl', wait: 1.9 })
        go([leg([pile, near], { back: true })], SPEED.back, 'curl')
        go(over(near, foot), SPEED.yard, 'carry')
        go([leg([foot, top])], SPEED.back, 'high')
        this.queue.push({ fill: 0, pose: 'tip', wait: 2.4 })
        go([leg([top, foot], { back: true })], SPEED.back, 'high')
    }

    /** Moves it on by `dt` seconds. `busy` is whether a truck is loading, `standing` where the yard's trucks are. */
    move(dt, busy, standing) {
        if (!this.work) return
        if (!this.queue.length) {
            if (busy) this.trip(standing)
            else {
                const home = this.place(this.work.rest)
                if (Math.hypot(home.x - this.at.x, home.z - this.at.z) < 1.5) return this.hold('dig', dt)
                for (const one of this.over(this.at, home, standing))
                    this.queue.push({ leg: { ...one, speed: SPEED.yard }, pose: 'carry' })
            }
        }
        const now = this.queue[0]
        this.hold(now.pose, dt)
        if (now.leg) {
            const left = now.leg.len - this.run
            const speed = Math.min(now.leg.speed, 0.5 + this.run * 1.4, 0.4 + left * 1.2)
            this.run += speed * dt
            const to = along(now.leg, this.run)
            // It bends round as it rolls, and never on the spot
            const off = Math.abs(turn(0, to.a - this.at.a, 1)) || 1
            this.at = { ...to, a: turn(this.at.a, to.a, Math.min(1, dt * 4, (TURN_PER_M * speed * dt) / off)) }
            if (this.run >= now.leg.len) this.next()
        } else {
            this.wait += dt
            if (now.color) this.heap.material.color.set(now.color)
            this.full += (now.fill - this.full) * Math.min(1, dt * 2.4)
            if (this.wait >= now.wait) this.next()
        }
        this.stand()
    }

    next() {
        this.queue.shift()
        Object.assign(this, { run: 0, wait: 0 })
    }

    hold(pose, dt) {
        POSE[pose].forEach((want, i) => (this.pose[i] += (want - this.pose[i]) * Math.min(1, dt * 1.9)))
        this.arms.rotation.z = this.pose[0]
        this.bucket.rotation.z = this.pose[1]
    }

    stand() {
        const { a, x, z } = this.at
        const under = (d) => {
            const p = step(this.at, a, d)
            return rise(this.work.ramp, p.x - this.plan.ox, this.plan.oz - p.z)
        }
        const [front, back] = [under(1.7), under(-1.7)]
        this.group.position.set(x, (front + back) / 2, z)
        this.group.rotation.set(0, -a, Math.atan2(front - back, 3.4), 'YXZ')
        this.heap.visible = this.full > 0.06
        this.heap.scale.setScalar(Math.max(0.01, this.full))
    }

    /** What falls or blows off it this frame, as where, and whether it is tipping or digging, or null. */
    spill() {
        const now = this.queue[0]
        if (!now || now.leg) return null
        const at = this.bucket.localToWorld(new THREE.Vector3(1.1, -0.2, 0))
        return { at, color: this.heap.material.color, tipping: now.pose === 'tip' && this.wait > 0.5 }
    }
}
