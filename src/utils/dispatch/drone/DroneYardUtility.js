import * as THREE from 'three'

import { batchPlant } from './DroneBatchPlantUtility'
import { yardBuilding } from './DroneBuildingUtility'
import { yardOf } from './DroneGroundUtility'
import { box, dice, Kit } from './DroneShapeUtility'
import { vehicle } from './DroneVehicleUtility'

const R = Math.PI / 180,
    X = Math.PI / 2
const BLOCK = '#c4c1b8'

/** Smooth lumps, the same every time for the same place. */
const lumps = (x, y, s) =>
    Math.sin(x * 1.3 + s) * Math.cos(y * 1.1 - s * 2) * 0.5 +
    Math.sin(x * 2.9 - y * 1.7 + s * 3) * 0.28 +
    Math.sin(x * 6.1 + y * 5.3 + s) * 0.12 +
    Math.sin(x * 13 - y * 11) * 0.05
/** How light a pile is at a point: damp and dark at the foot, drier toward its top, with runs down its sides. */
const heaped = (x, up, y, seed) =>
    0.8 +
    0.16 * Math.min(1, up * 1.3) +
    0.09 * lumps(x * 0.5, y * 0.5, seed) +
    0.07 * Math.sin(x * 2.3 + Math.sin(y * 0.9 + seed) * 1.6) * Math.min(1, up * 2)
/** Broken concrete lying over a pile. */
function rubble(k, [x, y, rx, ry, , color, a], high, r) {
    for (let i = 0; i < Math.min(420, rx * ry * 1.1); i++) {
        const t = r() * Math.PI * 2,
            q = Math.sqrt(r()) * 0.98,
            u = Math.cos(t) * q,
            v = Math.sin(t) * q,
            size = 0.5 + r() * r() * 2.2,
            g = box(size, size * (0.3 + r() * 0.5), size * (0.5 + r() * 0.5))
        g.rotateX(r() * 1.6 - 0.8)
            .rotateY(r() * 6)
            .translate(u * rx, high(u, v) + size * 0.1, v * ry)
        k.add('block', g, {
            at: [x, 0, -y],
            color: new THREE.Color(color).multiplyScalar(0.72 + r() * 0.4),
            rot: [0, a * R, 0]
        })
    }
}
/** Rock or sand in a bay of stacked blocks, high against the back wall and dug away at the open front. */
function bay(k, [x, y, rx, ry, h, color, a], seed) {
    const nx = Math.round(rx * 2.2),
        ny = Math.round(ry * 2.2),
        g = new THREE.PlaneGeometry(2 * rx - 0.8, 2 * ry, nx, ny).rotateX(-X),
        p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / rx,
            v = p.getZ(i) / ry,
            front = 1 + 0.16 * Math.sin(u * 2.4 + seed) + 0.07 * Math.sin(u * 7 - seed),
            slope = Math.min(1, Math.max(0, (front - v) / 1.15)),
            scoop = 0.16 * Math.sin(u * rx * 0.75 + seed) * Math.sin(v * 3 + seed * 2)
        const top = slope ** 0.8 * (0.86 + scoop + 0.14 * lumps(u * rx * 0.35, v * ry * 0.35, seed))
        p.setY(i, Math.max(0.02, Math.min(1.08, top) * h * (1 - 0.14 * u * u)))
    }
    g.computeVertexNormals()
    k.add('grit', g, {
        at: [x, 0, -y],
        color,
        rot: [0, a * R, 0],
        shade: (u, v, w) => heaped(u, v / h, w, seed)
    })
    const c = Math.cos(a * R),
        s = Math.sin(a * R),
        at = (u, v) => [x + u * c - v * s, y + u * s + v * c]
    wall(k, [at(-rx, -ry * 0.55), at(-rx, ry), at(rx, ry), at(rx, -ry * 0.55)], Math.max(1.9, h * 0.72))
}
/** A stockpile as the loader and the belt leave it: a few peaks run together, steep at the sides, scuffed at the foot. */
function pile(k, [x, y, rx, ry, h, color, a = 0, kind = 0], seed) {
    if (kind === 1) return bay(k, [x, y, rx, ry, h, color, a], seed)
    const r = dice(seed + 3),
        rings = 20,
        spokes = 52,
        pos = [0, 0, 0],
        idx = [],
        n = Math.max(1, Math.round((Math.max(rx, ry) / Math.min(rx, ry)) * 1.6)),
        long = rx >= ry,
        peaks = []
    for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : (i / (n - 1) - 0.5) * 1.05
        peaks.push([(long ? t : 0) + (r() - 0.5) * 0.22, (long ? 0 : t) + (r() - 0.5) * 0.22, 0.78 + r() * 0.3])
    }
    const high = (u, v) => {
        const edge = Math.max(0, 1 - Math.hypot(u, v))
        let top = 0
        for (const [pu, pv, q] of peaks)
            top = Math.max(
                top,
                q *
                    (1.06 -
                        Math.hypot((u - pu) * (long ? n * 0.62 + 0.38 : 1), (v - pv) * (long ? 1 : n * 0.62 + 0.38)) *
                            1.02)
            )
        return Math.max(
            0,
            Math.min(edge * 2.1, Math.max(top, edge * 0.55)) * h * (1 + 0.13 * lumps(u * 3, v * 3, seed))
        )
    }
    pos[1] = high(0, 0)
    for (let i = 1; i <= rings; i++)
        for (let j = 0; j < spokes; j++) {
            const t = (j / spokes) * Math.PI * 2,
                q = (i / rings) * (1 + 0.07 * Math.sin(t * 3 + seed) + 0.045 * Math.sin(t * 7 - seed)),
                u = Math.cos(t) * q,
                v = Math.sin(t) * q
            pos.push(u * rx, i === rings ? 0 : high((u * (i / rings)) / q, (v * (i / rings)) / q), v * ry)
        }
    for (let j = 0; j < spokes; j++) idx.push(0, 1 + ((j + 1) % spokes), 1 + j)
    for (let i = 0; i < rings - 1; i++)
        for (let j = 0; j < spokes; j++) {
            const p = 1 + i * spokes + j,
                q = 1 + i * spokes + ((j + 1) % spokes)
            idx.push(p, q, p + spokes, q, q + spokes, p + spokes)
        }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    if (kind === 2) rubble(k, [x, y, rx, ry, h, color, a], high, r)
    k.add('grit', g, {
        at: [x, 0, -y],
        color,
        rot: [0, a * R, 0],
        shade: (u, v, w) => heaped(u, v / h, w, seed)
    })
}
function wall(k, pts, high = 2.4) {
    const rows = Math.max(1, Math.round(high / 0.61))
    for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1],
            [bx, by] = pts[i],
            len = Math.hypot(bx - ax, by - ay),
            n = Math.max(1, Math.round(len / 1.83)),
            a = Math.atan2(by - ay, bx - ax)
        for (let h = 0; h < rows; h++)
            for (let j = 0; j < n; j++) {
                const t = (j + 0.5 + (h % 2 ? 0.25 : 0)) / (n + 0.25)
                k.add('block', box(len / n - 0.05, 0.58, 0.62), {
                    at: [ax + (bx - ax) * t, h * 0.61 + 0.3, -(ay + (by - ay) * t)],
                    color: (j * 7 + h * 3) % 5 ? BLOCK : '#b3b0a6',
                    rot: [0, a, 0]
                })
            }
    }
}
/** Stone as it is out in the weather, which is never as pale as it looks from the air. */
function dusty(color) {
    const tone = new THREE.Color(color)
    const light = tone.r * 0.33 + tone.g * 0.5 + tone.b * 0.17
    return `#${tone.multiplyScalar(light > 0.42 ? 0.42 / light + (1 - 0.42 / light) * 0.35 : 1).getHexString()}`
}
/** Everything that stands on a yard, gathered by material. */
export function buildYard(code) {
    const Y = yardOf(code),
        k = new Kit()
    for (const b of Y.bld || []) yardBuilding(k, b)
    ;(Y.pile || []).forEach((p, i) => pile(k, [...p.slice(0, 5), dusty(p[5]), ...p.slice(6)], (+code || 1) + i))
    for (const w of Y.wall || []) wall(k, w)
    batchPlant(k, Y.rig)
    // A slump stand: a raised catwalk with steps beside the truck's hopper
    for (const [x, y, a] of Y.slump || []) {
        const put = (mat, g, u, h, v, color) => {
            g.translate(u, h, v)
            k.add(mat, g, { at: [x, 0, -y], color, rot: [0, a * R, 0] })
        }
        put('steel', box(4.2, 0.12, 1.3), 0.6, 2.7, 3.7, '#a8adb2')
        for (const u of [-1.3, 2.5])
            for (const v of [3.15, 4.25]) put('steel', box(0.14, 2.7, 0.14), u, 1.35, v, '#a8adb2')
        for (const v of [3.1, 4.3]) put('steel', box(4.2, 0.07, 0.07), 0.6, 3.75, v, '#d8b23a')
        for (const u of [-1.4, 0.6, 2.6])
            for (const v of [3.1, 4.3]) put('steel', box(0.07, 1, 0.07), u, 3.25, v, '#d8b23a')
        for (let i = 0; i < 7; i++) put('steel', box(0.42, 0.06, 1), -1.7 - i * 0.38, 2.5 - i * 0.38, 3.7, '#a8adb2')
    }
    for (const spot of Y.cars || []) vehicle(k, spot, 4.6)
    return k.done()
}
