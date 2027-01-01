import { driveMap, ROAD, yardOf } from './DroneGroundUtility'
import { step } from './DronePlanUtility'

const maps = {}
/** The cheapest way across a yard from one point to another, over the squares `driveMap` has priced. */
function across(code, A, B, busy = []) {
    const m = (maps[code] ||= driveMap(code)),
        { h, w, x0, y1 } = m,
        cost = busy.length ? m.cost.slice() : m.cost
    const cell = ([x, y]) =>
        Math.max(0, Math.min(w - 1, Math.floor((x - x0) / 2))) +
        w * Math.max(0, Math.min(h - 1, Math.floor((y1 - y) / 2)))
    // Round the trucks standing in the way
    for (const [bx, by] of busy)
        for (let u = -6; u <= 6; u += 2)
            for (let v = -6; v <= 6; v += 2) if (Math.hypot(u, v) < 7) cost[cell([bx + u, by + v])] += 22
    const s = cell(A),
        e = cell(B),
        D = new Float32Array(w * h).fill(Infinity),
        from = new Int32Array(w * h).fill(-1),
        heap = [[0, s]]
    D[s] = 0
    const ex = e % w,
        ey = (e / w) | 0
    while (heap.length) {
        const [, i] = heap[0],
            last = heap.pop()
        if (heap.length) {
            let j = 0
            heap[0] = last
            for (;;) {
                let c = 2 * j + 1
                if (c >= heap.length) break
                if (heap[c + 1]?.[0] < heap[c][0]) c++
                if (heap[c][0] >= heap[j][0]) break
                ;[heap[c], heap[j]] = [heap[j], heap[c]]
                j = c
            }
        }
        if (i === e) break
        const x = i % w,
            y = (i / w) | 0
        for (let dx = -1; dx < 2; dx++)
            for (let dy = -1; dy < 2; dy++) {
                const u = x + dx,
                    v = y + dy
                if ((!dx && !dy) || u < 0 || v < 0 || u >= w || v >= h) continue
                const n = v * w + u,
                    q = D[i] + cost[n] * (dx && dy ? 1.414 : 1)
                if (q < D[n] - 1e-4) {
                    D[n] = q
                    from[n] = i
                    heap.push([q + Math.hypot(u - ex, v - ey), n])
                    let j = heap.length - 1
                    while (j && heap[(j - 1) >> 1][0] > heap[j][0]) {
                        const k = (j - 1) >> 1
                        ;[heap[k], heap[j]] = [heap[j], heap[k]]
                        j = k
                    }
                }
            }
    }
    const out = []
    for (let i = e; i >= 0; i = from[i]) out.push([x0 + (i % w) * 2 + 1, y1 - ((i / w) | 0) * 2 - 1])
    return out.reverse()
}
function free(code, L, p) {
    const m = (maps[code] ||= driveMap(code)),
        x = Math.floor((p.x - L.ox - m.x0) / 2),
        y = Math.floor((m.y1 - (L.oz - p.z)) / 2)
    return x >= 0 && y >= 0 && x < m.w && y < m.h && m.cost[y * m.w + x] < 9
}
const ahead = (code, L, s, sign) => [9, 12, 15].every((d) => free(code, L, step(s, s.a, d * sign)))

/** Rounds the corners off a path and spaces its points evenly. */
function smooth(pts) {
    let q = pts.filter((p, i) => !i || Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) > 0.3)
    for (let r = 0; r < 4; r++) {
        const o = [q[0]]
        for (let i = 1; i < q.length; i++) {
            const a = q[i - 1],
                b = q[i]
            if (i > 1) o.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 })
            if (i < q.length - 1) o.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 })
        }
        o.push(q[q.length - 1])
        q = o
    }
    return q
}
function leg(pts, more = {}) {
    const points = smooth(pts),
        at = [0]
    for (let i = 1; i < points.length; i++)
        at.push(at[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z))
    return { at, len: at[at.length - 1], points, ...more }
}
const thin = (path) => path.filter((_, i) => i && i < path.length - 1 && i % 4 === 0)
/** Backs a truck out of `s` so its nose ends up pointing toward `to`. */
function backOut(s, to) {
    const k = Math.cos(s.a + Math.PI / 2) * (to.x - s.x) + Math.sin(s.a + Math.PI / 2) * (to.z - s.z) > 0 ? 1 : -1
    const end = step(s, s.a, -15, -8 * k)
    return {
        a: s.a + (k * Math.PI) / 2,
        end,
        leg: leg([s, step(s, s.a, -6), step(s, s.a, -11), step(s, s.a, -14, -2.5 * k), end], { back: true })
    }
}

/** The legs a truck drives from one place to another. Yard to road goes out of the gate, where it leaves the yard and
 *  turns up on the road below; coming back is the same the other way round. */
export function drive(code, L, from, to, standing = []) {
    const Y = yardOf(code),
        legs = [],
        P = ([x, y]) => L.P(x, y),
        back = (p) => [p.x - L.ox, L.oz - p.z]
    const gate = P(Y.gate),
        busy = standing.filter((p) => p.yard && p !== from && p !== to).map(back)
    const yardLeg = (A, a0, B, a1, extra, mid = []) => {
        const s = a0 === null ? A : step(A, a0, 8),
            e = a1 === null ? B : step(B, a1, -10)
        const stops = [s, ...mid, e],
            pts = [A]
        if (a0 !== null) pts.push(step(A, a0, 4))
        for (let i = 1; i < stops.length; i++) {
            pts.push(stops[i - 1])
            pts.push(...thin(across(code, back(stops[i - 1]), back(stops[i]), busy)).map(P))
        }
        pts.push(e)
        if (a1 !== null) pts.push(step(B, a1, -5))
        pts.push(B)
        legs.push(leg(pts, extra))
    }
    const roadLeg = (pts, extra) => legs.push(leg(pts, extra))
    if (from.yard) {
        let A = from,
            a = from.a
        const aim = to.yard ? to : P(Y.via.out[0])
        if (from.kind === 'load' || !ahead(code, L, from, 1)) {
            const b = backOut(from, aim)
            legs.push(b.leg)
            A = b.end
            a = b.a
        }
        if (to.yard) {
            arrive(A, a)
            return legs
        }
        const v = Y.via.out[Y.via.out.length - 1],
            out = P(v),
            g = Math.atan2(gate.z - out.z, gate.x - out.x)
        yardLeg(A, a, gate, g, { shrink: true }, Y.via.out.map(P))
    } else if (from.kind === 'site') {
        const b = step(from, from.a, -3.5)
        if (!to.yard) {
            const s = { x: -L.w / 2 + L.X - 2, z: to.z }
            roadLeg([from, b], { back: true })
            roadLeg(to.dir < 0 ? [b, { x: s.x + 15, z: to.z }, s, { ...to, x: to.x + 6 }, to] : [b, s, to])
            return legs
        }
    }
    if (to.yard) {
        if (!from.yard) {
            const end = { x: -L.w / 2 + 3, z: from.z }
            if (Math.hypot(from.x - end.x, from.z - end.z) > 2) roadLeg([from, end], { shrink: true })
            const n = P(Y.via.in[0])
            arrive(gate, Math.atan2(n.z - gate.z, n.x - gate.x), Y.via.in.map(P), { grow: true })
        }
        return legs
    }
    const start = { x: -L.w / 2 + 3, z: to.kind === 'site' ? from.z : to.z }
    if (to.kind === 'site') {
        const A = from.yard ? { x: start.x, z: L.rz + ROAD.job } : from,
            mid = { x: -L.w / 2 + L.X + 4, z: A.z }
        roadLeg([A, mid, { x: to.x - 9, z: L.rz + 17 }, step(to, to.a, -5), to], from.yard ? { grow: true } : {})
    } else if (from.yard)
        roadLeg(to.dir > 0 ? [start, { ...to, x: to.x - 6 }, to] : [{ x: -L.w / 2 + L.X, z: to.z }, to], { grow: true })
    else roadLeg([from, to])
    return legs

    function arrive(A, a, mid = [], extra = {}) {
        const nose = to.kind === 'load' || (ahead(code, L, to, -1) && !(to.kind === 'park' && ahead(code, L, to, 1)))
        if (nose) return yardLeg(A, a, to, to.a, extra, mid)
        // Pull past the spot, then back into it.
        const k = Math.cos(to.a + Math.PI / 2) * (to.x - A.x) + Math.sin(to.a + Math.PI / 2) * (to.z - A.z) > 0 ? 1 : -1
        const q = step(to, to.a, 15, 8 * k)
        yardLeg(A, a, q, to.a + (k * Math.PI) / 2, extra, mid)
        legs.push(leg([q, step(to, to.a, 14, 2.5 * k), step(to, to.a, 11), step(to, to.a, 5), to], { back: true }))
    }
}
/** Where a truck is `d` metres along a leg, and the way it faces. */
export function along({ at, back, len, points }, d) {
    const find = (q) => {
        q = Math.max(0, Math.min(len, q))
        let lo = 0,
            hi = at.length - 1
        while (hi - lo > 1) {
            const m = (lo + hi) >> 1
            if (at[m] <= q) lo = m
            else hi = m
        }
        const t = (q - at[lo]) / (at[hi] - at[lo] || 1),
            a = points[lo],
            b = points[hi]
        return [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t]
    }
    const r = Math.min(2.8, len / 4),
        [x, z] = find(d),
        c = Math.max(r, Math.min(len - r, d))
    const [x0, z0] = find(c - r),
        [x1, z1] = find(c + r)
    return { a: Math.atan2(z1 - z0, x1 - x0) + (back ? Math.PI : 0), x, z }
}
