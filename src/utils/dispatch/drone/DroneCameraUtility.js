import * as THREE from 'three'

const FULL_TURN = Math.PI * 2
/** A small yard is seen from no nearer than one this size, so it still looks small. */
const LEAST = { d: 100, w: 165 }
/** How much nearer the camera rests than where the whole property is in view. */
const CLOSER = 1.265
/** The camera's rest: how far over it leans, in radians. */
const LEAN = 0.8
const LEAN_TALL = 0.72

/** The shorter way round from angle `a` to `b`, `t` of the way there. */
export function turn(a, b, t) {
    let d = (b - a) % FULL_TURN
    if (d > Math.PI) d -= FULL_TURN
    if (d < -Math.PI) d += FULL_TURN
    return a + d * t
}

/** Where the camera stands, looking from `az` and `pol`, for ground `width` by `depth` to just fill a frame: how far
 *  back, and where it aims so the space is even on every side. */
export function frameGround({ aspect, fov }, width, depth, az, pol, tall = 9) {
    const v = Math.tan(THREE.MathUtils.degToRad(fov / 2))
    const h = v * aspect
    const back = new THREE.Vector3().setFromSphericalCoords(1, pol, az)
    const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az))
    const up = back.clone().cross(right)
    const most = { down: -Infinity, left: -Infinity, right: -Infinity, up: -Infinity }
    for (const x of [-width / 2, width / 2])
        for (const z of [-depth / 2, depth / 2])
            for (const y of [-3, tall]) {
                const p = new THREE.Vector3(x, y, z)
                const near = p.dot(back)
                most.right = Math.max(most.right, h * near + p.dot(right))
                most.left = Math.max(most.left, h * near - p.dot(right))
                most.up = Math.max(most.up, v * near + p.dot(up))
                most.down = Math.max(most.down, v * near - p.dot(up))
            }
    return {
        across: (most.right + most.left) / 2 / h,
        az,
        dist: Math.max((most.right + most.left) / 2 / h, (most.up + most.down) / 2 / v),
        pol,
        target: right.multiplyScalar((most.right - most.left) / 2).addScaledVector(up, (most.up - most.down) / 2)
    }
}

/** How far back the camera rests from a yard of this size, whichever way it is then seen from. */
function restAt(camera, { d, w }, tall, wide, pol) {
    // In a frame far wider than it is high, a deep yard is measured from its side so it isn't small in the middle
    const az = tall && w > d * 1.05 ? -1.25 : !tall && d > w * (wide ? 0.95 : 1.45) ? (wide ? -1.2 : -0.95) : -0.28
    const { across, dist } = frameGround(camera, tall ? w : Math.max(w, LEAST.w), Math.max(d, LEAST.d), az, pol, 14)
    return Math.max(dist * (tall ? 0.84 : wide ? 0.88 : 0.95), across * (tall ? 0.96 : 1)) / CLOSER
}

/** Where a drone over one yard is, `seconds` after it started moving and `round` turned from its own path. It starts from
 *  the side the words on the ground read best from, then drifts side to side over the property, circles it, or holds
 *  still. */
export function overYard(camera, plan, motion, seconds, round = 0) {
    const tall = camera.aspect < 0.95
    const wide = camera.aspect > 2.1
    const { look } = plan
    const turned = (seconds / 50) * FULL_TURN
    let az = look.az + round
    let pol = tall ? LEAN_TALL : LEAN
    const rest = restAt(camera, plan, tall, wide, pol)
    if (motion !== 'still') pol += 0.07 * Math.sin((seconds / 34) * FULL_TURN)
    if (motion === 'circle') az += (seconds / 80) * FULL_TURN
    if (motion === 'sweep') az += (tall || wide ? 0.24 : 0.5) * Math.sin(turned)
    const view = frameGround(camera, look.w, look.d, az, pol, 8)
    view.target.add(new THREE.Vector3(look.x, 0, look.z))
    view.dist = Math.min(rest, Math.max(view.dist, rest * (tall ? 0.6 : 0.92)))
    return view
}

/** Where the drone stands to see every plant at once. */
export const overAll = (camera, { d, w }) => frameGround(camera, w, d, 0, 0.56, 2)
