import * as THREE from 'three'

import { paintGround, paintRoad, ROAD, yardOf } from './DroneGroundUtility'
import { box, flatTop, rounded } from './DroneShapeUtility'
import { buildYard } from './DroneYardUtility'

const EDGE = 7
const DASH = 8

export function texture(canvas) {
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 16
    return map
}
const flat = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness })

/** The road under a yard, with its lanes named, its moving dashes, and the job's slab. */
function roadSection(add, plan) {
    const { X, pad, rz, w } = plan
    const middle = rz + ROAD.d / 2
    const { cv, text } = paintRoad(w)
    const c = cv.getContext('2d')
    text('TO JOB  →', 5, ROAD.job, 4.6)
    text('INTERNAL TRANSIT  →', 5, ROAD.transit, 2.6)
    c.textAlign = 'right'
    text('←  TO PLANT', X - 5, ROAD.plant, 4.6)
    c.textAlign = 'center'
    c.save()
    c.translate(X + 8, ROAD.d / 2)
    c.rotate(-Math.PI / 2)
    text('ON SITE', 0, 0, 4.6)
    c.restore()
    add(flatTop(w, ROAD.d, 5), new THREE.MeshStandardMaterial({ map: texture(cv), roughness: 0.95 }), 0, 0, middle)

    const count = Math.floor((X - 4) / DASH)
    const dashes = [
        [11.7, 1],
        [22, -1]
    ].map(([z, dir]) => {
        const mesh = new THREE.InstancedMesh(box(4.4, 0.03, 0.34), flat('#f0c23c', 0.8), count)
        mesh.receiveShadow = true
        mesh.frustumCulled = false
        mesh.userData = { dir, slid: 0, x: -w / 2 + 4.5, z: rz + z }
        return mesh
    })

    // The day's pour: forms and steel, with concrete filling them by the share of yards gone
    const left = -w / 2 + X + 16
    const z = rz + 17.1
    const wide = pad - 2
    add(box(wide, 0.3, 4.6).translate(wide / 2, 0.1, 0), flat('#8f6f4c'), left, 0, z)
    for (const s of [-1, 1]) {
        const form = box(wide + 0.4, 0.7, 0.2).translate(wide / 2, 0.35, 0)
        add(form, flat('#c99a5d'), left, 0, z + s * 2.4).castShadow = true
    }
    const bars = new THREE.InstancedMesh(box(0.1, 0.08, 4.4), flat('#6c4a3a'), Math.floor(wide / 1.1))
    for (let i = 0; i < bars.count; i++)
        bars.setMatrixAt(i, new THREE.Matrix4().setPosition(left + i * 1.1 + 0.5, 0.34, z))
    const fill = add(box(1, 0.5, 4.5).translate(0.5, 0.32, 0), flat('#d9dad8', 0.6), left, 0, z)
    return { bars, dashes, fill, wide }
}

/** A flat band of `wide` metres round a yard's edge. */
function border(w, d, r, wide) {
    const shape = new THREE.Shape(rounded(w + wide, d + wide, r + wide / 2).getPoints(8))
    shape.holes.push(new THREE.Path(rounded(w - wide, d - wide, r - wide / 2).getPoints(8)))
    return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2)
}

/** One plant's whole model: its yard, everything standing on it, and the road under it. */
export function buildModel(code, plan, materials, water, words) {
    const group = new THREE.Group()
    const { d, ox, oz, yardD, yardW } = plan
    const add = (shape, material, x, y, z) => {
        const mesh = new THREE.Mesh(shape, material)
        mesh.position.set(x, y, z)
        mesh.receiveShadow = true
        group.add(mesh)
        return mesh
    }
    const middle = -d / 2 + yardD / 2
    const coarse = texture(paintGround(code, 1100, words))
    const ground = add(
        flatTop(yardW, yardD, EDGE),
        new THREE.MeshStandardMaterial({ map: coarse, roughness: 0.96 }),
        0,
        0,
        middle
    )
    // A line round the property, lit only while its row on the board would flash
    const rim = new THREE.MeshBasicMaterial({ opacity: 0, transparent: true })
    add(border(yardW, yardD, EDGE, 2.4), rim, 0, 0.08, middle).receiveShadow = false
    const road = roadSection(add, plan)
    group.add(road.bars, ...road.dashes)
    for (const [name, shape] of Object.entries(buildYard(code)))
        add(shape, materials[name], ox, 0, oz).castShadow = true
    const [x0, x1, y0, y1] = yardOf(code).view
    for (const pond of yardOf(code).water || []) {
        const inside = pond.map(
            ([x, y]) =>
                new THREE.Vector2(Math.max(x0 + 1.5, Math.min(x1 - 1.5, x)), Math.max(y0 + 1.5, Math.min(y1 - 1.5, y)))
        )
        add(new THREE.ShapeGeometry(new THREE.Shape(inside)).rotateX(-Math.PI / 2), water, ox, 0.05, oz)
    }
    return { coarse, dashes: road.dashes, fill: road.fill, fillWidth: road.wide, ground, group, grow: 0, rim }
}

/** Slides the road's dashes under the trucks rolling on it, `speed` metres a second. */
export function rollRoad(mesh, speed, dt) {
    const { dir, x, z } = mesh.userData
    const length = mesh.count * DASH
    mesh.userData.slid = (mesh.userData.slid + dir * speed * dt + length) % length
    const at = new THREE.Matrix4()
    for (let i = 0; i < mesh.count; i++)
        mesh.setMatrixAt(i, at.makeTranslation(x + ((i * DASH + mesh.userData.slid) % length), 0.03, z))
    mesh.instanceMatrix.needsUpdate = true
}
