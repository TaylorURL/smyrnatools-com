import * as THREE from 'three'

import { batchPlant } from './DroneBatchPlantUtility'
import { yardOf } from './DroneGroundUtility'
import { box, cyl, dice, Kit, rbox } from './DroneShapeUtility'

const R = Math.PI / 180,
    X = Math.PI / 2
const BLOCK = '#c4c1b8'

function gable(w, d, h, rise) {
    const s = new THREE.Shape(
        [
            [-d / 2, 0],
            [d / 2, 0],
            [d / 2, h],
            [0, h + rise],
            [-d / 2, h]
        ].map(([x, y]) => new THREE.Vector2(x, y))
    )
    const g = new THREE.ExtrudeGeometry(s, { bevelEnabled: false, depth: w })
    g.translate(0, 0, -w / 2)
    g.rotateY(X)
    return g
}
/** A metal building under a low pitched roof, with its roll-up doors down one long side. */
function building(k, [x, y, w, d, a, h, roof, side]) {
    const at = [x, 0, -y],
        rot = [0, a * R, 0]
    const put = (mat, g, color) => k.add(mat, g, { at, color, rot })
    const shift = (g, u, v, q) => g.translate(u, v, q)
    if (h < 2.6) {
        put('matte', shift(box(w, h, d), 0, h / 2, 0), roof)
        put('matte', shift(box(w + 0.5, 0.25, d + 0.5), 0, h, 0), '#a3a198')
        return
    }
    const long = w >= d,
        W = long ? w : d,
        D = long ? d : w,
        rise = Math.min(1.8, D * 0.07),
        spin = (g) => (long ? g : g.rotateY(X))
    put(
        'matte',
        spin(gable(W, D, h, rise)),
        side ? new THREE.Color(side) : new THREE.Color(roof).lerp(new THREE.Color('#e9e6de'), 0.55)
    )
    const len = Math.hypot(D / 2, rise) + 0.35,
        tilt = Math.atan2(rise, D / 2)
    for (const s of [-1, 1]) {
        const slab = box(W + 0.7, 0.16, len)
        slab.rotateX(s * tilt)
        put('paint', spin(shift(slab, 0, h + rise / 2 + 0.1, (s * D) / 4)), roof)
        for (let i = 1; i < W / 3; i++) {
            const rib = box(0.07, 0.06, len)
            rib.rotateX(s * tilt)
            put(
                'paint',
                spin(shift(rib, -W / 2 + i * 3, h + rise / 2 + 0.22, (s * D) / 4)),
                new THREE.Color(roof).multiplyScalar(0.9)
            )
        }
    }
    const big = h >= 6,
        n = big ? Math.max(2, Math.round(W / 6.5)) : Math.max(1, Math.round(W / 8)),
        dw = big ? 4.3 : 1.2,
        dh = big ? 4.8 : 2.1
    for (const s of [-1, 1])
        for (let i = 0; i < n; i++)
            put(
                'matte',
                spin(shift(box(dw, dh, 0.1), ((i + 0.5) / n - 0.5) * W, dh / 2, s * (D / 2 + 0.03))),
                big ? '#70757b' : '#5d6268'
            )
    if (!big)
        for (const s of [-1, 1])
            for (let i = 0; i < n; i++)
                put('glass', spin(shift(box(1.3, 0.9, 0.1), ((i + 0.5) / n - 0.5) * W + 2, 1.75, s * (D / 2 + 0.03))))
}
/** Smooth lumps, the same every time for the same place. */
const lumps = (x, y, s) =>
    Math.sin(x * 1.3 + s) * Math.cos(y * 1.1 - s * 2) * 0.5 +
    Math.sin(x * 2.9 - y * 1.7 + s * 3) * 0.28 +
    Math.sin(x * 6.1 + y * 5.3 + s) * 0.12 +
    Math.sin(x * 13 - y * 11) * 0.05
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
        k.add('matte', g, {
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
    k.add('matte', g, {
        at: [x, 0, -y],
        color,
        rot: [0, a * R, 0],
        shade: (u, v, w) => 0.9 + 0.1 * lumps(u * 0.6, w * 0.6, seed) + 0.1 * Math.min(1, v / h)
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
    k.add('matte', g, {
        at: [x, 0, -y],
        color,
        rot: [0, a * R, 0],
        shade: (u, v, w) => 0.93 + 0.1 * lumps(u * 0.5, w * 0.5, seed) + 0.06 * Math.min(1, v / h)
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
                k.add('matte', box(len / n - 0.05, 0.58, 0.62), {
                    at: [ax + (bx - ax) * t, h * 0.61 + 0.3, -(ay + (by - ay) * t)],
                    color: (j * 7 + h * 3) % 5 ? BLOCK : '#b3b0a6',
                    rot: [0, a, 0]
                })
            }
    }
}
/** A tree at its measured height. */
/** One tree of a few round clumps of leaves, `h` metres high. */
export function tree(k, x, y, h, r, clumps = 7) {
    const s = Math.min(7.5, Math.max(2.2, h * 0.52)),
        z = -y,
        base = new THREE.Color().setHSL(0.235 + r() * 0.07, 0.3 + r() * 0.12, 0.15 + r() * 0.07)
    k.add('dark', cyl(0.08 + s * 0.03, h * 0.6, 5), { at: [x, h * 0.3, z], color: '#54463a' })
    for (let i = 0; i < clumps; i++) {
        const q = new THREE.IcosahedronGeometry(s * (i ? 0.27 + r() * 0.12 : 0.44), 1),
            p = q.attributes.position
        for (let j = 0; j < p.count; j++) {
            const n = 1 + 0.17 * Math.sin(p.getX(j) * 3.1 + i * 2) * Math.cos(p.getZ(j) * 2.7 + p.getY(j) * 2.1 + i)
            p.setXYZ(j, p.getX(j) * n, p.getY(j) * n * 0.85, p.getZ(j) * n)
        }
        // Round normals, so a clump shades like leaves and not like a cut stone
        for (let j = 0; j < p.count; j++) {
            const l = Math.hypot(p.getX(j), p.getY(j), p.getZ(j))
            q.attributes.normal.setXYZ(j, p.getX(j) / l, p.getY(j) / l, p.getZ(j) / l)
        }
        const a = i * 2.4 + r(),
            o = i ? s * (0.24 + r() * 0.2) : 0,
            cy = h * (i ? 0.44 + r() * 0.36 : 0.74)
        k.add('leaf', q, {
            at: [x + Math.cos(a) * o, cy, z + Math.sin(a) * o],
            color: base.clone().multiplyScalar(0.9 + r() * 0.3),
            shade: (u, v) => 0.62 + 0.62 * Math.min(1, Math.max(0, v / (h * 1.15)))
        })
    }
}
function car(k, x, y, a, color) {
    const rot = [0, a, 0],
        at = [x, 0, -y]
    const g = (w, h, d, u, v) => {
        const q = rbox(w, h, d, 0.16)
        q.translate(u, v, 0)
        return q
    }
    k.add('paint', g(4.3, 0.75, 1.75, 0, 0.72), { at, color, rot })
    k.add('glass', g(2.3, 0.56, 1.5, -0.2, 1.3), { at, rot })
    k.add('paint', g(1.7, 0.1, 1.4, -0.25, 1.6), { at, color, rot })
}
/** Everything that stands on a yard, gathered by material. */
export function buildYard(code) {
    const Y = yardOf(code),
        k = new Kit(),
        r = dice(+code || 1)
    for (const b of Y.bld || []) building(k, b)
    ;(Y.pile || []).forEach((p, i) => pile(k, p, (+code || 1) + i))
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
    const paint = ['#eceded', '#2f3338', '#8c1c22', '#b9bec3', '#39506e', '#eceded', '#6c7177']
    for (const [x, y, w, d, a] of Y.lanes || [])
        for (let i = 0; i < Math.floor(w / 2.7); i++)
            for (const e of [-1, 1]) {
                if (r() < 0.35) continue
                const u = -w / 2 + (i + 0.5) * 2.7,
                    v = e * (d / 2 - 2.4),
                    c = Math.cos(a * R),
                    s = Math.sin(a * R)
                car(k, x + u * c - v * s, y + u * s + v * c, a * R + X * e, paint[Math.floor(r() * 7)])
            }
    for (const [x, y, h] of Y.trees) tree(k, x, y, h, r)
    return k.done()
}
