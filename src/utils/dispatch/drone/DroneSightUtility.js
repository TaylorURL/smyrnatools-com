import * as THREE from 'three'

import { overYard } from './DroneCameraUtility'

const rad = Math.PI / 180
/** The frames a yard is seen in, a wide page and a phone, and the scene camera's own angle. */
const FRAMES = [2.2, 0.8]
const FOV = 24
/** A tree's crown against its height: where its middle is, and how far it reaches up and out from there. */
const CROWN = { middle: 0.62, out: 0.5, up: 0.44 }

/** Points over each word painted on a yard, in the model's own metres. */
function wordPoints(labels, P) {
    const points = []
    for (const [text, x, y, deg, h] of labels)
        for (let i = -6; i <= 6; i++)
            for (const j of [-0.4, 0.4]) {
                const along = (i / 6) * 0.36 * text.length * h
                const { x: px, z } = P(
                    x + Math.cos(deg * rad) * along - Math.sin(deg * rad) * j * h,
                    y + Math.sin(deg * rad) * along + Math.cos(deg * rad) * j * h
                )
                points.push(new THREE.Vector3(px, 0, z))
            }
    return points
}

/** Whether a tree `h` metres high at `x`, `z` stands in the way of `line`, looking up it from its foot. */
function blocks({ x, z }, h, { ahead, from }) {
    const out = h * CROWN.out
    const near = (x - from.x) * ahead.x + (z - from.z) * ahead.z
    const flat = ahead.x ** 2 + ahead.z ** 2
    const reach = out / Math.sqrt(flat)
    for (let t = Math.max(0, near / flat - reach); t <= near / flat + reach; t += 0.5) {
        const wide = Math.hypot(from.x + ahead.x * t - x, from.z + ahead.z * t - z) / out
        const high = (from.y + ahead.y * t - h * CROWN.middle) / (h * CROWN.up)
        if (wide ** 2 + high ** 2 < 1) return true
    }
    return false
}

/** A yard's trees, with any that would hide a painted word from where its camera starts kept low enough to read it over.
 *  One with no room at all is left out. */
export function clearWords(trees, labels, plan) {
    const points = wordPoints(labels, plan.P)
    const lines = FRAMES.flatMap((aspect) => {
        const { az, dist, pol, target } = overYard({ aspect, fov: FOV }, plan, 'still', 0)
        const eye = new THREE.Vector3().setFromSphericalCoords(dist, pol, az).add(target)
        return points.map((from) => ({ ahead: eye.clone().sub(from).normalize(), from }))
    })
    return trees.flatMap((tree) => {
        let { h } = tree
        while (h >= 2 && lines.some((line) => blocks(tree, h, line))) h -= 1
        return h >= 2 || h === tree.h ? [{ ...tree, h }] : []
    })
}
