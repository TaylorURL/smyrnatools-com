import * as THREE from 'three'

import { box, cyl, noise, rbox } from './DroneShapeUtility'

const R = Math.PI / 180,
    X = Math.PI / 2
const WHITE = '#eeede8',
    STEEL = '#b9bdc0',
    DEEP = '#82878c',
    RAIL = '#d8b23a',
    BLOCK = '#c4c1b8',
    WEAR = '#9c978c'
const ROCK = ['#cdb185', '#c9c6be', '#8d9093', '#b79a6c', '#d6d2c6']

/** Places shapes around a spot turned `a` degrees: along, up, and to the left, in metres. */
function spot(k, x, y, a = 0) {
    const at = [x, 0, -y],
        rot = [0, a * R, 0]
    const put = (mat, shape, along, up, left, color, more) =>
        k.add(mat, shape.translate(along, up, -left), { at, color, rot, ...more })
    /** A straight bar between two points given the same way. */
    put.bar = (from, to, width, color = STEEL, mat = 'steel') => {
        const [u, h, v] = from,
            [u2, h2, v2] = to,
            len = Math.hypot(u2 - u, h2 - h, v2 - v),
            q = box(width, len, width)
        q.applyQuaternion(
            new THREE.Quaternion().setFromUnitVectors(
                new THREE.Vector3(0, 1, 0),
                new THREE.Vector3(u2 - u, h2 - h, v - v2).normalize()
            )
        )
        put(mat, q, (u + u2) / 2, (h + h2) / 2, (v + v2) / 2, color)
    }
    return put
}
/** Crossed bars that stiffen one side of a frame. */
function crossed(put, from, to, low, high, color = DEEP) {
    const [u, v] = from,
        [u2, v2] = to
    put.bar([u, low, v], [u2, high, v2], 0.1, color)
    put.bar([u, high, v], [u2, low, v2], 0.1, color)
}
/** A handrail round a platform. */
function rails(put, w, d, h, color = RAIL) {
    for (const s of [-1, 1]) {
        for (const up of [0.55, 1.1]) {
            put('steel', box(w, 0.05, 0.05), 0, h + up, (s * d) / 2, color)
            put('steel', box(0.05, 0.05, d), (s * w) / 2, h + up, 0, color)
        }
        for (let i = 0; i <= Math.round(w / 1.3); i++)
            put('steel', box(0.05, 1.1, 0.05), -w / 2 + (i * w) / Math.round(w / 1.3), h + 0.55, (s * d) / 2, color)
        for (let i = 1; i < Math.round(d / 1.3); i++)
            put('steel', box(0.05, 1.1, 0.05), (s * w) / 2, h + 0.55, -d / 2 + (i * d) / Math.round(d / 1.3), color)
    }
}
/** A half turn of pipe over the top of something, across its side. */
const bend = (r, thick) => new THREE.TorusGeometry(r, thick, 8, 12, Math.PI).rotateY(X)
function ladder(put, u, v, low, high, color = DEEP) {
    for (const o of [-0.22, 0.22]) put('steel', box(0.05, high - low, 0.05), u + o, (low + high) / 2, v, color)
    for (let h = low + 0.3; h < high; h += 0.6) put('steel', box(0.44, 0.04, 0.04), u, h, v, color)
}

const BUILD = {
    /** Washout pits, side by side along their length: [x, y, along, across, degrees, how many, water colours]. */
    basin(k, [x, y, w, d, a, n = 1, ...water]) {
        const put = spot(k, x, y, a),
            cell = w / n
        put('matte', box(w + 0.5, 0.08, d + 0.5), 0, 0.04, 0, '#b9b6ad')
        for (const s of [-1, 1]) put('block', box(w + 0.35, 1.1, 0.32), 0, 0.55, (s * d) / 2, BLOCK)
        for (let i = 0; i <= n; i++)
            put('block', box(0.32, 1.1, d), -w / 2 + i * cell, 0.55, 0, i % 2 ? '#bab7ad' : BLOCK)
        for (let i = 0; i < n; i++) {
            const mid = -w / 2 + (i + 0.5) * cell
            put('pool', box(cell - 0.34, 0.3, d - 0.34), mid, 0.35, 0, water[i % water.length] || '#4d7a63')
            // What has settled, banked up at the end the trucks wash into
            const long = d * (0.22 + 0.2 * noise(x + y + i * 3))
            const bank = new THREE.PlaneGeometry(cell - 0.34, long, 7, 5).rotateX(-Math.PI / 2)
            const { position } = bank.attributes
            for (let j = 0; j < position.count; j++) {
                const t = position.getZ(j) / long + 0.5
                const rough = noise(j + i * 50 + x) * 0.14 + Math.sin(position.getX(j) * 1.7 + i) * 0.1
                position.setY(j, t * 0.62 - 0.12 + rough * (1 - t * 0.4))
            }
            bank.computeVertexNormals()
            put('block', bank, mid, 0.45, (d - 0.34 - long) / 2, '#aaa79d')
        }
    },

    /** A belt from one point to another, each with its height: [x, y, height, x, y, height]. */
    belt(k, [x, y, low, x2, y2, high, color = STEEL]) {
        const run = Math.hypot(x2 - x, y2 - y),
            put = spot(k, x, y, Math.atan2(y2 - y, x2 - x) / R),
            full = Math.hypot(run, high - low),
            pitch = Math.atan2(high - low, run),
            lift = (t) => low + (high - low) * t
        const slab = (mat, g, up, side, tone) =>
            put(mat, g.translate(0, up, 0).rotateZ(pitch), run / 2, (low + high) / 2, side, tone)
        slab('dark', box(full, 0.08, 0.85), 0.1, 0, '#35383b')
        for (const s of [-1, 1]) {
            slab('steel', box(full, 0.14, 0.1), 0.06, s * 0.52, color)
            slab('steel', box(full, 0.12, 0.1), -0.75, s * 0.52, color)
            slab('steel', box(full, 0.05, 0.05), 1.05, s * 1.15, RAIL)
        }
        slab('steel', box(full, 0.06, 0.55), -0.02, 0.86, '#9da1a4')
        slab('dark', box(full, 0.05, 0.8), -0.62, 0, '#2c2f32')
        for (let i = 1; i < run / 1.2; i++) {
            const t = (i * 1.2) / run
            for (const s of [-1, 1])
                put('steel', cyl(0.07, 0.42, 7).rotateX(X + s * 0.5), t * run, lift(t) + 0.02, s * 0.28, '#8b9094')
        }
        put('steel', rbox(0.7, 0.45, 0.45, 0.06), run - 0.2, high - 0.1, -0.95, '#5f7f9b')
        const bays = Math.round(run / 1.5)
        for (let i = 0; i < bays; i++)
            for (const s of [-1, 1]) {
                const t = i / bays,
                    q = (i + 1) / bays,
                    up = i % 2
                put.bar(
                    [t * run, lift(t) + (up ? 0 : -0.75), s * 0.52],
                    [q * run, lift(q) + (up ? -0.75 : 0), s * 0.52],
                    0.07,
                    color
                )
                if (i % 2) put('steel', box(0.05, 1.05, 0.05), t * run, lift(t) + 0.55, s * 1.15, RAIL)
            }
        // Bents that hold it up, wider at the foot
        for (let i = 1; i <= Math.floor(run / 9); i++) {
            const t = i / (Math.floor(run / 9) + 1),
                h = lift(t) - 0.75
            for (const s of [-1, 1]) put.bar([t * run, 0, s * (0.6 + h * 0.13)], [t * run, h, s * 0.5], 0.17, DEEP)
            put('steel', box(0.1, 0.1, 1.2 + h * 0.13), t * run, h * 0.5, 0, DEEP)
            if (h > 4) put('steel', box(0.1, 0.1, 1.1), t * run, h * 0.8, 0, DEEP)
        }
        for (const t of [0, 1]) put('steel', cyl(0.3, 1.1, 14).rotateX(X), t * run, lift(t) - 0.15, 0, '#6c7176')
    },

    /** Overhead bins for rock and sand: [x, y, length, across, degrees, how many, top]. */
    bins(k, [x, y, len, d, a, n, top, color = '#dcdad2']) {
        const put = spot(k, x, y, a),
            cell = len / n,
            side = 1.9,
            slope = 1.9,
            low = top - side - slope
        for (let i = 0; i < n; i++) {
            const u = -len / 2 + (i + 0.5) * cell
            const hop = new THREE.CylinderGeometry(Math.SQRT1_2, 0.22, slope, 4, 1, true)
                .rotateY(Math.PI / 4)
                .scale(cell, 1, d)
            put('paint', hop, u, top - side - slope / 2, 0, new THREE.Color(color).multiplyScalar(0.94))
            put(
                'grit',
                new THREE.ConeGeometry(0.6, 1.1, 14).scale(cell * 0.8, 1, d * 0.8),
                u,
                top - 0.65,
                0,
                ROCK[i % 5]
            )
            put('grit', box(cell - 0.1, 0.1, d - 0.1), u, top - 1.05, 0, ROCK[i % 5])
            put('steel', rbox(0.9, 0.6, 0.9, 0.05), u, low - 0.2, 0, DEEP)
        }
        for (const s of [-1, 1]) {
            put('paint', box(len, side, 0.12), 0, top - side / 2, (s * d) / 2, color)
            for (const h of [top, top - side]) put('steel', box(len + 0.2, 0.18, 0.22), 0, h, (s * d) / 2, STEEL)
        }
        for (let i = 0; i <= n; i++) {
            const u = -len / 2 + i * cell
            put('paint', box(0.12, side, d), u, top - side / 2, 0, color)
            for (const s of [-1, 1]) {
                put('steel', box(0.3, top - side, 0.3), u, (top - side) / 2, (s * d) / 2, STEEL)
                put('steel', box(0.14, side, 0.14), u, top - side / 2, s * (d / 2 + 0.1), STEEL)
                if (i < n && (i === 0 || i === n - 1))
                    crossed(put, [u, (s * d) / 2], [u + cell, (s * d) / 2], 0.3, low - 0.4)
            }
            crossed(put, [u, -d / 2], [u, d / 2], 0.3, low - 1.3)
        }
        // The weigh belt underneath, and a walkway down one side
        put('dark', box(len + 0.8, 0.12, 0.9), 0, low - 0.95, 0, '#3b3e42')
        for (const s of [-1, 1]) put('steel', box(len + 0.8, 0.3, 0.1), 0, low - 1, s * 0.5, STEEL)
        put('steel', box(len, 0.08, 0.8), 0, top - side, d / 2 + 0.55, '#9da1a4')
        for (const h of [0.55, 1.1]) put('steel', box(len, 0.05, 0.05), 0, top - side + h, d / 2 + 0.93, RAIL)
        for (let i = 0; i <= n * 2; i++)
            put('steel', box(0.05, 1.1, 0.05), -len / 2 + (i * len) / n / 2, top - side + 0.55, d / 2 + 0.93, RAIL)
    },

    /** A container, shed or control room: [x, y, along, across, degrees, height, colour, stripe]. */
    box(k, [x, y, w, d, a, h, color = WHITE, stripe]) {
        const put = spot(k, x, y, a),
            dim = new THREE.Color(color).multiplyScalar(0.84)
        put('matte', rbox(w, h - 0.15, d, 0.05), 0, h / 2 + 0.1, 0, color)
        for (let i = 0; i < w / 0.55 - 1; i++)
            for (const s of [-1, 1])
                put('matte', box(0.14, h - 0.5, 0.06), -w / 2 + 0.5 + i * 0.55, h / 2 + 0.1, s * (d / 2 + 0.02), dim)
        put(
            'matte',
            box(w + 0.1, 0.12, d + 0.1),
            0,
            h + 0.05,
            0,
            new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.25)
        )
        if (stripe) put('matte', box(w + 0.12, 0.05, 0.5), 0, h + 0.12, 0, stripe)
        for (const o of [-0.5, 0.5])
            put('matte', box(0.05, h - 0.5, d * 0.44), w / 2 + 0.02, h / 2 + 0.1, o * d * 0.47, dim)
        for (const i of [-1, 1])
            for (const j of [-1, 1]) {
                put('steel', box(0.2, h, 0.2), i * (w / 2 - 0.07), h / 2 + 0.05, j * (d / 2 - 0.07), dim)
                if (i > 0) put('steel', cyl(0.035, h - 0.5, 6), w / 2 + 0.08, h / 2 + 0.1, j * d * 0.16, STEEL)
            }
        // One somebody works in has a door, windows and an air unit
        if (color === WHITE && w > 4) {
            put('glass', box(1.5, 0.95, 0.06), w * 0.2, h * 0.6, d / 2 + 0.08)
            put('steel', box(1.66, 0.08, 0.1), w * 0.2, h * 0.6 - 0.52, d / 2 + 0.08, STEEL)
            put('matte', box(0.95, 2.05, 0.07), -w * 0.22, 1.2, d / 2 + 0.08, '#6a7178')
            put('steel', rbox(0.9, 0.7, 0.5, 0.05), -w * 0.02, h * 0.66, -d / 2 - 0.25, '#c6c9ca')
            put('dark', box(0.7, 0.5, 0.04), -w * 0.02, h * 0.66, -d / 2 - 0.52, '#3b4045')
        }
    },

    /** The steel tower trucks load under: [x, y, along, across, degrees, height]. */
    deck(k, [x, y, w, d, a, h, color = WHITE]) {
        const put = spot(k, x, y, a),
            u = w / 2 - 0.2,
            v = d / 2 - 0.2
        for (const i of [-u, u]) for (const j of [-v, v]) put('steel', box(0.34, h, 0.34), i, h / 2, j, STEEL)
        for (const low of [h - 3.3, h - 0.25]) {
            for (const j of [-v, v]) put('steel', box(w, 0.34, 0.2), 0, low, j, STEEL)
            for (const i of [-u, u]) put('steel', box(0.2, 0.34, d), i, low, 0, STEEL)
        }
        for (const j of [-v, v]) {
            put.bar([-u, 0.4, j], [-u + 1.1, h - 3.4, j], 0.1, DEEP)
            put.bar([u, 0.4, j], [u - 1.1, h - 3.4, j], 0.1, DEEP)
        }
        put('steel', rbox(w, 0.14, d, 0.03), 0, h, 0, '#9da1a4')
        // The weigh batcher, and the rubber boot that hangs down to a truck's hopper
        put('paint', rbox(w * 0.62, 1.9, d * 0.62, 0.08), 0, h - 1.35, 0, color)
        put('paint', cyl(0.5, 1.3, 4, d * 0.42).rotateY(Math.PI / 4), 0, h - 2.9, 0, '#d5d4ce')
        const boot = Math.max(0.6, h - 3.55 - 4.15)
        put('dark', cyl(0.5, boot, 18, 0.62), 0, 4.15 + boot / 2, 0, '#2b2d30')
        rails(put, w, d, h)
        ladder(put, u + 0.35, 0, 0.3, h + 1)
        // Batcher ribs and air rams, pipes down a leg, and lamps over the truck
        for (const i of [-1, 0, 1])
            for (const s of [-1, 1])
                put('paint', box(0.09, 1.8, 0.07), i * w * 0.2, h - 1.35, s * (d * 0.31 + 0.03), '#c9c8c2')
        for (const s of [-1, 1]) {
            put('metal', cyl(0.09, 1, 10).rotateZ(0.5), s * 0.5, h - 3.2, 0.5, '#d4d7d9')
            put('light', box(0.4, 0.14, 0.3), s * (u - 0.3), h - 0.5, v, '#fff4d6')
        }
        for (const o of [0.16, 0.3]) put('steel', cyl(0.05, h, 8), -u + o, h / 2, v + 0.2, o > 0.2 ? '#4f7ea8' : DEEP)
        put('steel', rbox(0.7, 1.1, 0.35, 0.04), -u + 0.2, 1.5, -v - 0.3, '#8f979c')
        put('light', cyl(0.14, 0.26, 12), u, h + 1.3, v, '#ff9d1c')
    },

    /** The hoppers a loader fills: [x, y, length, across, degrees, how many, top]. */
    feed(k, [x, y, len, d, a, n = 1, top = 4.2, color = '#d5d3cb']) {
        const put = spot(k, x, y, a),
            cell = len / n
        for (let i = 0; i < n; i++) {
            const u = -len / 2 + (i + 0.5) * cell
            const hop = new THREE.CylinderGeometry(Math.SQRT1_2, 0.16, 2.3, 4, 1, true)
                .rotateY(Math.PI / 4)
                .scale(cell - 0.1, 1, d - 0.1)
            put('paint', hop, u, top - 1.35, 0, color)
            put('grit', new THREE.ConeGeometry(0.42, 0.7, 12).scale(cell, 1, d), u, top - 1, 0, ROCK[i % 3])
        }
        for (const s of [-1, 1]) {
            put('paint', box(len + 0.1, 0.5, 0.1), 0, top, (s * d) / 2, color)
            put('steel', box(len, 0.24, 0.16), 0, top - 2.6, s * (d / 2 - 0.1), DEEP)
        }
        for (let i = 0; i <= n; i++) {
            const u = -len / 2 + i * cell
            put('paint', box(0.1, 0.5, d), u, top, 0, color)
            for (const s of [-1, 1]) put('steel', box(0.22, top, 0.22), u, top / 2, (s * d) / 2, STEEL)
        }
    },

    /** A dust collector: [x, y, along, across, degrees, height]. */
    filter(k, [x, y, w, d, a, h]) {
        const put = spot(k, x, y, a)
        for (const u of [-1, 1])
            for (const v of [-1, 1])
                put('steel', box(0.2, h * 0.5, 0.2), u * (w / 2 - 0.1), h * 0.25, v * (d / 2 - 0.1))
        put(
            'paint',
            new THREE.CylinderGeometry(Math.SQRT1_2, 0.2, h * 0.24, 4, 1).rotateY(Math.PI / 4).scale(w, 1, d),
            0,
            h * 0.4,
            0,
            '#cfcec8'
        )
        put('paint', rbox(w, h * 0.46, d, 0.06), 0, h * 0.75, 0, '#e4e2db')
        for (let i = -2; i <= 2; i++)
            for (const s of [-1, 1])
                put('paint', box(0.08, h * 0.44, 0.06), (i * w) / 5, h * 0.75, s * (d / 2 + 0.03), '#cfcec8')
        put('steel', cyl(0.28, h * 0.5, 14), w / 2 + 0.3, h * 0.72, 0, STEEL)
        rails(put, w, d, h)
    },

    /** A tank lying on its side: [x, y, length, degrees, radius, colour]. */
    pig(k, [x, y, len, a, r = 1.35, color = WHITE]) {
        const put = spot(k, x, y, a),
            up = r + 0.75
        put('paint', new THREE.CapsuleGeometry(r, len - 2 * r, 6, 24).rotateZ(X), 0, up, 0, color)
        for (let i = -2; i <= 2; i++)
            put(
                'paint',
                cyl(r + 0.03, 0.08, 24).rotateZ(X),
                (i * (len - 2 * r)) / 4.4,
                up,
                0,
                new THREE.Color(color).multiplyScalar(0.88)
            )
        for (const u of [-0.32, 0.32]) {
            put('steel', box(0.35, 1.1, r * 1.7), u * len, 0.55, 0, DEEP)
            put('steel', box(0.5, 0.12, r * 2), u * len, 0.06, 0, DEEP)
        }
        for (const u of [-0.2, 0.1]) put('steel', cyl(0.28, 0.25, 12), u * len, up + r + 0.05, 0, STEEL)
        put('steel', box(len * 0.55, 0.05, 0.05), 0, up + r + 0.5, 0.4, RAIL)
        ladder(put, 0, r + 0.1, 0.2, up + r + 0.5)
    },

    /** A light or power pole: [x, y, height]. */
    pole(k, [x, y, h]) {
        const put = spot(k, x, y)
        put('dark', cyl(0.17, h, 8, 0.11), 0, h / 2, 0, '#6b5a48')
        put('dark', box(2.2, 0.14, 0.14), 0, h - 0.7, 0, '#6b5a48')
    },

    /** A dirt ramp up to the hoppers between block walls: [x, y of the high end, degrees downhill, length, width, height]. */
    ramp(k, [x, y, a, len, w, h, color = '#aea48f']) {
        const put = spot(k, x, y, a)
        const shape = new THREE.Shape([
            new THREE.Vector2(0, 0),
            new THREE.Vector2(len, 0),
            new THREE.Vector2(len * 0.22, h),
            new THREE.Vector2(0, h)
        ])
        const g = new THREE.ExtrudeGeometry(shape, { bevelEnabled: false, depth: w, steps: 1 })
        put('grit', g, 0, 0.01, w / 2, color)
        for (const s of [-0.28, 0.28]) {
            const track = box(Math.hypot(len * 0.78, h), 0.03, w * 0.17).rotateZ(-Math.atan2(h, len * 0.78))
            put('matte', track, len * 0.61, h / 2 + 0.03, s * w, new THREE.Color(color).multiplyScalar(0.88))
        }
        // Two-foot blocks stacked in steps down both sides
        const n = Math.round(len / 1.8)
        for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n,
                rise = h * Math.min(1, (1 - t) / 0.78) + 0.55
            for (let j = 0; j * 0.6 < rise; j++)
                for (const s of [-1, 1])
                    put(
                        'block',
                        box(len / n - 0.05, 0.57, 0.6),
                        t * len,
                        j * 0.6 + 0.3,
                        s * (w / 2 + 0.3),
                        (i + j) % 3 ? BLOCK : '#b5b2a8'
                    )
        }
    },

    /** A steel storage bin for cement: [x, y, radius, top, where its shell starts, colour, band colour]. */
    silo(k, [x, y, r, top, leg = 8, color = WHITE, band]) {
        const put = spot(k, x, y, 20),
            shell = new THREE.Color(color),
            lip = top - 1.5
        const cone = Math.min(2.8, leg * 0.35)
        for (let i = 0; i < 4; i++) {
            const a = Math.PI / 4 + i * X,
                b = a + X,
                q = r * 0.9
            put('steel', box(0.26, leg + 0.6, 0.26), Math.cos(a) * q, (leg + 0.6) / 2, Math.sin(a) * q, STEEL)
            for (let h = 0; h < leg - cone - 0.5; h += leg * 0.45)
                crossed(
                    put,
                    [Math.cos(a) * q, Math.sin(a) * q],
                    [Math.cos(b) * q, Math.sin(b) * q],
                    h + 0.3,
                    Math.min(h + leg * 0.45, leg)
                )
        }
        put('paint', cyl(0.35, cone, 28, r), 0, leg - cone / 2, 0, '#d9d8d2')
        put('paint', cyl(r, lip - leg, 34), 0, (lip + leg) / 2, 0, color)
        for (let h = leg; h < lip; h += 2.4)
            put('paint', cyl(r + 0.035, 0.08, 34), 0, h, 0, shell.clone().multiplyScalar(0.88))
        if (band) put('paint', cyl(r + 0.05, (lip - leg) * 0.16, 34), 0, leg + (lip - leg) * 0.56, 0, band)
        put('paint', cyl(r, 0.5, 34, r * 0.35), 0, lip + 0.25, 0, shell.clone().multiplyScalar(0.93))
        for (let i = 0; i < 12; i++) {
            const a = (i * Math.PI) / 6,
                b = a + Math.PI / 6,
                q = r - 0.08
            put('steel', box(0.05, 1.1, 0.05), Math.cos(a) * q, lip + 0.55, Math.sin(a) * q, RAIL)
            for (const h of [0.55, 1.1])
                put.bar(
                    [Math.cos(a) * q, lip + h, Math.sin(a) * q],
                    [Math.cos(b) * q, lip + h, Math.sin(b) * q],
                    0.05,
                    RAIL
                )
        }
        // Upright seams, a hatch and a dust filter on its roof, and the pipe cement is blown up
        for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3 + 0.3
            const seam = box(0.05, lip - leg, 0.07).rotateY(-a)
            put(
                'paint',
                seam,
                Math.cos(a) * (r + 0.01),
                (lip + leg) / 2,
                Math.sin(a) * (r + 0.01),
                shell.clone().multiplyScalar(0.94)
            )
        }
        put('steel', rbox(1, 1.5, 1, 0.08), r * 0.25, lip + 1.05, 0, '#d2d4d4')
        put('steel', rbox(1.14, 0.12, 1.14, 0.04), r * 0.25, lip + 1.82, 0, DEEP)
        put('steel', cyl(0.34, 0.24, 14), -r * 0.42, lip + 0.52, r * 0.2, '#a7abae')
        put('steel', bend(0.32, 0.1), 0, lip + 0.66, r - 0.16, STEEL)
        put('dark', cyl(0.13, 0.3, 10), 0, 1, r + 0.16, '#3a3d41')
        put('steel', cyl(0.1, lip - 0.4, 8), 0, lip / 2 + 0.5, r + 0.16, STEEL)
        ladder(put, 0, -r - 0.22, 2.4, lip + 1.1)
        for (let h = leg; h < lip; h += 1.1)
            put('steel', new THREE.TorusGeometry(0.4, 0.025, 4, 8, Math.PI).rotateX(X), 0, h, -r - 0.3, DEEP)
    },

    /** Upright tanks for water and admixture: [x, y, how many, apart, degrees, radius, height, rows, colour]. */
    tanks(k, [x, y, n, gap, a, r, h, rows = 1, color = WHITE]) {
        const put = spot(k, x, y, a)
        for (let j = 0; j < rows; j++)
            for (let i = 0; i < n; i++) {
                const u = (i - (n - 1) / 2) * gap,
                    v = (j - (rows - 1) / 2) * gap * 1.05
                put('paint', cyl(r, h - r * 0.3, 22), u, (h - r * 0.3) / 2 + 0.1, v, color)
                put(
                    'paint',
                    new THREE.SphereGeometry(r, 22, 6, 0, 7, 0, X).scale(1, 0.4, 1),
                    u,
                    h - r * 0.3 + 0.1,
                    v,
                    color
                )
                put('dark', cyl(r * 0.24, 0.14, 12), u, h + 0.16, v, '#3c4045')
                for (const t of [0.3, 0.65])
                    put('paint', cyl(r + 0.02, 0.07, 22), u, h * t, v, new THREE.Color(color).multiplyScalar(0.86))
            }
        if (n > 1)
            for (let j = 0; j < rows; j++)
                put('matte', box(n * gap + 0.5, 0.2, 2 * r + 0.7), 0, 0.08, (j - (rows - 1) / 2) * gap * 1.05, WEAR)
    },

    /** A steel walkway between two points: [x, y, height, x, y, height]. */
    walk(k, [x, y, low, x2, y2, high]) {
        const run = Math.hypot(x2 - x, y2 - y),
            put = spot(k, x, y, Math.atan2(y2 - y, x2 - x) / R)
        for (const s of [-1, 1]) {
            for (const up of [-0.6, 0, 1.05])
                put.bar([0, low + up, s * 0.5], [run, high + up, s * 0.5], up > 1 ? 0.05 : 0.1, up > 1 ? RAIL : STEEL)
            for (let i = 0; i <= run / 1.6; i++) {
                const t = Math.min(1, (i * 1.6) / run),
                    h = low + (high - low) * t
                put('steel', box(0.06, 1.65, 0.06), t * run, h + 0.22, s * 0.5, STEEL)
            }
        }
        put.bar([0, low, 0], [run, high, 0], 0.5, '#a5a9ac')
        for (let i = 1; i <= run / 7; i++) {
            const t = (i * 7) / run,
                h = low + (high - low) * t
            for (const s of [-1, 1]) put('steel', box(0.15, h, 0.15), t * run, h / 2, s * 0.5, DEEP)
        }
    }
}
/** Every machine of a plant that stays put, each built from its own measured place, turn and size. */
export function batchPlant(k, rig) {
    for (const [name, ...sizes] of rig) BUILD[name]?.(k, sizes)
}
/** What a machine covers on the ground, as [x, y, along, across, degrees], for trucks to go round. */
export function footprint([name, x, y, ...q]) {
    if (name === 'silo') return [x, y, q[0] * 1.9, q[0] * 1.9, 0]
    if (['basin', 'bins', 'box', 'feed', 'filter'].includes(name)) return [x, y, q[0], q[1], q[2]]
    if (name === 'pig') return [x, y, q[0], 2.8, q[1]]
    if (name === 'tanks') return [x, y, q[0] * q[1], (q[5] || 1) * q[1], q[2]]
    if (name === 'loader') return [x, y, 7, 3, q[0]]
    if (name === 'ramp') {
        const [a, len, w] = q
        return [x + (Math.cos(a * R) * len) / 2, y + (Math.sin(a * R) * len) / 2, len, w + 1.2, a]
    }
    return null
}
/** Where a yard's machines of one kind stand or run. */
export const rigsOf = (Y, kind) => (Y.rig || []).filter(([name]) => name === kind).map(([, ...sizes]) => sizes)
