import { BLOCKED, driveMap } from './DroneGroundUtility'
import { step } from './DronePlanUtility'

const maps = {}
const mapOf = (code) => (maps[code] ||= driveMap(code))
/** Whether a point in a yard is clear of its buildings, piles and water. */
export function openAt(code, [x, y]) {
    const { cost, h, w, x0, y1 } = mapOf(code)
    const [u, v] = [Math.floor((x - x0) / 2), Math.floor((y1 - y) / 2)]
    return u >= 0 && v >= 0 && u < w && v < h && cost[v * w + u] < BLOCKED
}

/** The cheapest way across a yard from one point to another, over the squares `driveMap` has priced. */
function across(code, A, B, busy = []) {
    const m = mapOf(code),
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
/** A path as a leg to drive, `more` saying how: `back` for in reverse, `shrink` to go out of sight at its end. */
export function leg(pts, more = {}) {
    const points = smooth(pts),
        at = [0]
    for (let i = 1; i < points.length; i++)
        at.push(at[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z))
    return { at, len: at[at.length - 1], points, ...more }
}
const thin = (path) => path.filter((_, i) => i && i < path.length - 1 && i % 4 === 0)
/** How much of the way from `p` to `q` is straight ahead for something facing `a`: 1 all of it, -1 straight back. */
const facing = (a, p, q) => Math.cos(Math.atan2(q.z - p.z, q.x - p.x) - a)

/** A short drive straight to a place, leaving the way the truck faces and arriving the way it will stand, so it turns as it
 *  rolls and never on the spot. */
export function curve(from, to) {
    const reach = Math.min(8, Math.hypot(to.x - from.x, to.z - from.z) * 0.45)
    const out = facing(from.a, from, to) > -0.3 ? [step(from, from.a, reach)] : []
    return leg([from, ...out, step(to, to.a, -reach), to])
}

/** How a truck pulls out towards `first`: backing round to face it when it lies behind and there is room, as `clear` says,
 *  or straight from where it is. */
function setOff(from, first, clear) {
    if (facing(from.a, from, first) > -0.3) return { out: [], start: from }
    const side = Math.sin(Math.atan2(first.z - from.z, first.x - from.x) - from.a) > 0 ? -1 : 1
    const bend = step(from, from.a, -5)
    const end = step(from, from.a, -10, 5 * side)
    if (!clear(end)) return { out: [], start: from }
    const a = Math.atan2(bend.z - end.z, bend.x - end.x)
    return { out: [leg([from, bend, end], { back: true })], start: { ...end, a } }
}

/** The legs from where a truck stands to its next place in a yard, going round buildings and piles, and round trucks
 *  `standing` in the way. It backs up when its nose still points away from where it went. */
export function drive(code, plan, from, to, standing = []) {
    const back = (p) => [p.x - plan.ox, plan.oz - p.z]
    const far = Math.hypot(to.x - from.x, to.z - from.z)
    if (far < 30 && facing(to.a, from, to) < -0.5) return [leg([from, step(to, to.a, 5), to], { back: true })]
    if (far < 14) return [curve(from, to)]
    const path = (start, end) => {
        const points = across(code, back(start), back(end), standing.map(back))
        return thin(points).map(([x, y]) => plan.P(x, y))
    }
    const { out, start } = setOff(from, path(from, to)[0] || to, (p) => openAt(code, back(p)))
    const ahead = step(start, start.a, 6)
    const before = step(to, to.a, -7)
    if (facing(to.a, from, to) > -0.3) return [...out, leg([start, ahead, ...path(ahead, before), before, to])]
    // Facing back the way it came, so it pulled past its place and backed in
    const side = Math.sin(Math.atan2(to.z - from.z, to.x - from.x) - to.a) > 0 ? 1 : -1
    const past = step(to, to.a, 14, 5 * side)
    return [...out, leg([start, ahead, ...path(ahead, past), past]), leg([past, step(to, to.a, 6), to], { back: true })]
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
