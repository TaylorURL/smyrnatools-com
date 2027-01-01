import * as THREE from 'three'

import { paintGround, yardOf } from './DroneGroundUtility'
import { Loader } from './DroneLoaderUtility'
import { flatTop, rounded } from './DroneShapeUtility'
import { clearWords } from './DroneSightUtility'
import { groundSurface } from './DroneSurfaceUtility'
import { plantTrees } from './DroneTreeUtility'
import { paintWet } from './DroneWearUtility'
import { buildYard } from './DroneYardUtility'

const EDGE = 7

export function texture(canvas) {
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 16
    return map
}

/** A flat band of `wide` metres round a yard's edge. */
function border(w, d, r, wide) {
    const shape = new THREE.Shape(rounded(w + wide, d + wide, r + wide / 2).getPoints(8))
    shape.holes.push(new THREE.Path(rounded(w - wide, d - wide, r - wide / 2).getPoints(8)))
    return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2)
}

/** One plant's whole model: its yard, and everything standing on it. */
export function buildModel(code, plan, materials, water, words) {
    const group = new THREE.Group()
    const { d, ox, oz, w } = plan
    const add = (shape, material, x, y, z) => {
        const mesh = new THREE.Mesh(shape, material)
        mesh.position.set(x, y, z)
        mesh.receiveShadow = true
        group.add(mesh)
        return mesh
    }
    const coarse = texture(paintGround(code, 1100, words))
    const ground = add(
        flatTop(w, d, EDGE),
        groundSurface(new THREE.MeshStandardMaterial({ map: coarse, roughness: 0.94 }), {
            fade: [w, d],
            puddles: new THREE.CanvasTexture(paintWet(yardOf(code), +code || 1))
        }),
        0,
        0,
        0
    )
    ground.renderOrder = -1
    // A line round the property, lit only while its row on the board would flash
    const rim = new THREE.MeshBasicMaterial({ opacity: 0, transparent: true })
    add(border(w, d, EDGE, 2.4), rim, 0, 0.08, 0).receiveShadow = false
    // The same over its whole ground, for when every plant is in view
    const film = new THREE.MeshBasicMaterial({ depthWrite: false, opacity: 0, transparent: true })
    add(flatTop(w, d, EDGE), film, 0, 0.1, 0).receiveShadow = false
    for (const [name, shape] of Object.entries(buildYard(code)))
        add(shape, materials[name], ox, 0, oz).castShadow = true
    const trees = yardOf(code).trees.map(([x, y, h]) => ({ ...plan.P(x, y), h, near: true, y: 0 }))
    group.add(plantTrees(clearWords(trees, yardOf(code).label, plan), materials, +code || 1))
    const [x0, x1, y0, y1] = yardOf(code).view
    for (const pond of yardOf(code).water || []) {
        const inside = pond.map(
            ([x, y]) =>
                new THREE.Vector2(Math.max(x0 + 1.5, Math.min(x1 - 1.5, x)), Math.max(y0 + 1.5, Math.min(y1 - 1.5, y)))
        )
        add(new THREE.ShapeGeometry(new THREE.Shape(inside)).rotateX(-Math.PI / 2), water, ox, 0.05, oz)
    }
    const loader = new Loader(code, plan, materials)
    if (loader.group) group.add(loader.group)
    return { coarse, film, ground, group, loader, rim }
}
