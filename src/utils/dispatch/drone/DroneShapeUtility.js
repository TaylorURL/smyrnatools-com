import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Gathers shapes into one geometry per material, so each material is a single draw however many copies there are. */
export class Kit {
    parts = {}
    add(mat, geo, { at = [0, 0, 0], rot = [0, 0, 0], color = '#ffffff', shade = null, uv = false } = {}) {
        const g = geo.index ? geo.toNonIndexed() : geo.clone()
        g.applyMatrix4(
            new THREE.Matrix4().compose(
                new THREE.Vector3(...at),
                new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
                new THREE.Vector3(1, 1, 1)
            )
        )
        for (const k of Object.keys(g.attributes))
            if (!['position', 'normal', uv && 'uv'].includes(k)) g.deleteAttribute(k)
        const c = new THREE.Color(color),
            n = g.attributes.position.count,
            a = new Float32Array(n * 3)
        const at3 = g.attributes.position
        for (let i = 0; i < n; i++) {
            const q = shade ? shade(at3.getX(i), at3.getY(i), at3.getZ(i)) : 1
            a.set([c.r * q, c.g * q, c.b * q], i * 3)
        }
        g.setAttribute('color', new THREE.BufferAttribute(a, 3))
        ;(this.parts[mat] ||= []).push(g)
        return this
    }
    done() {
        return Object.fromEntries(Object.entries(this.parts).map(([k, v]) => [k, mergeGeometries(v)]))
    }
}
export const rbox = (x, y, z, r = 0.08, s = 2) =>
    new RoundedBoxGeometry(x, y, z, s, Math.min(r, x / 2.01, y / 2.01, z / 2.01))
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z)
export const cyl = (r, h, n = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n)
/** A side outline, pushed out across the truck's width with softened edges, `smooth` steps round each. */
export function profile(points, width, bevel = 0.06, smooth = 2) {
    const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))
    const g = new THREE.ExtrudeGeometry(s, {
        bevelEnabled: true,
        bevelSegments: smooth,
        bevelSize: bevel,
        bevelThickness: bevel,
        curveSegments: 6,
        depth: width - bevel * 2
    })
    g.translate(0, 0, -(width - bevel * 2) / 2)
    return g
}
/** A round bar between two points. */
export function bar(a, b, r, n = 8) {
    const A = new THREE.Vector3(...a),
        B = new THREE.Vector3(...b),
        d = B.clone().sub(A)
    const g = new THREE.CylinderGeometry(r, r, d.length(), n)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
    const m = A.add(B).multiplyScalar(0.5)
    g.translate(m.x, m.y, m.z)
    return g
}
/** A rectangle with round corners, as an outline. */
export function rounded(width, depth, r) {
    const s = new THREE.Shape(),
        x = width / 2,
        y = depth / 2
    s.moveTo(-x + r, -y)
    s.lineTo(x - r, -y)
    s.absarc(x - r, -y + r, r, -Math.PI / 2, 0)
    s.lineTo(x, y - r)
    s.absarc(x - r, y - r, r, 0, Math.PI / 2)
    s.lineTo(-x + r, y)
    s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI)
    s.lineTo(-x, -y + r)
    s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5)
    return s
}
/** A flat top whose picture covers it edge to edge. */
export function flatTop(width, depth, r) {
    const g = new THREE.ShapeGeometry(rounded(width, depth, r), 10),
        p = g.attributes.position,
        uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / width + 0.5, p.getY(i) / depth + 0.5)
    return g.rotateX(-Math.PI / 2)
}
/** The thick base under a flat top. */
export const slab = (width, depth, r, h) =>
    new THREE.ExtrudeGeometry(rounded(width, depth, r), { bevelEnabled: false, curveSegments: 10, depth: h })
        .rotateX(-Math.PI / 2)
        .translate(0, -h - 0.02, 0)

/** Gives a long job's loop a `rest` to await, which lets a frame be drawn whenever the job has held the page a while. */
export function breather(most = 7) {
    let since = performance.now()
    return async () => {
        if (performance.now() - since < most) return
        await new Promise((done) => setTimeout(done))
        since = performance.now()
    }
}

/** A run of numbers between 0 and 1 that is the same every time for the same seed. */
export function dice(seed) {
    let s = seed * 7919 + 13
    return () => (s = (s * 16807) % 2147483647) / 2147483647
}
/** One such number for a whole number. */
export const noise = (i) => {
    const v = Math.sin(i * 127.1) * 43758.5453
    return v - Math.floor(v)
}
