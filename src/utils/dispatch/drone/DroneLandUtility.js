import * as THREE from 'three'

import { dice, Kit } from './DroneShapeUtility'
import { tree } from './DroneYardUtility'

/** How far the land round a plant runs each way from its middle, in metres. */
export const LAND = 450
const TREE = 10
const lot = new THREE.Vector3()
/** The colour the land fades into before it ends. */
export const HAZE = { day: '#d9dfde', night: '#1d242b' }

async function read(code) {
    const [map, land] = await Promise.all([
        new THREE.TextureLoader().loadAsync(`/drone/${code}-land.jpg`),
        fetch(`/drone/${code}-land.json`).then((reply) => reply.json())
    ])
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    return { ...land, map }
}

/** A building one metre each way, under a low roof a little brighter than its walls. */
function shed() {
    const side = new THREE.Shape([
        new THREE.Vector2(-0.5, 0),
        new THREE.Vector2(0.5, 0),
        new THREE.Vector2(0.5, 0.86),
        new THREE.Vector2(0, 1),
        new THREE.Vector2(-0.5, 0.86)
    ])
    const shape = new THREE.ExtrudeGeometry(side, { bevelEnabled: false, depth: 1 })
        .translate(0, 0, -0.5)
        .rotateY(Math.PI / 2)
    const { count } = shape.attributes.position
    const tones = Array.from({ length: count }, (_, i) => (shape.attributes.normal.getY(i) > 0.5 ? 1 : 0.74))
    shape.setAttribute(
        'color',
        new THREE.Float32BufferAttribute(
            tones.flatMap((tone) => [tone, tone, tone]),
            3
        )
    )
    return shape
}

/** The real ground, trees and buildings round one plant, placed in its model's own metres. */
export async function buildLand(code, plan, materials, most) {
    const { box, map, tree: trees } = await read(code)
    const group = new THREE.Group()
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(LAND * 2, LAND * 2).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ map, roughness: 0.97 })
    )
    ground.position.set(0, -0.3, -plan.d / 2 + plan.yardD / 2)
    ground.receiveShadow = true
    group.add(ground)

    const m = new THREE.Matrix4()
    const size = new THREE.Vector3()
    const facing = new THREE.Quaternion()
    const up = new THREE.Vector3(0, 1, 0)
    const color = new THREE.Color()
    const many = (shape, material, count) => {
        const mesh = new THREE.InstancedMesh(shape, material, count)
        mesh.frustumCulled = false
        mesh.receiveShadow = true
        group.add(mesh)
        return mesh
    }
    const roofs = many(shed(), new THREE.MeshStandardMaterial({ roughness: 0.8, vertexColors: true }), box.length)
    roofs.castShadow = true
    box.forEach(([x, y, w, d, a, h, roof], i) => {
        const { x: px, z } = plan.P(x, y)
        facing.setFromAxisAngle(up, (a * Math.PI) / 180)
        roofs.setMatrixAt(i, m.compose(lot.set(px, -0.3, z), facing, size.set(w, h, d)))
        roofs.setColorAt(i, color.set(roof))
    })

    const r = dice(+code || 1)
    const count = Math.min(most, trees.length / 3)
    const kit = new Kit()
    tree(kit, 0, 0, TREE, r, 4)
    for (const [name, shape] of Object.entries(kit.done())) {
        const mesh = many(shape, materials[name], count)
        for (let i = 0; i < count; i++) {
            const [x, y, h] = trees.slice(i * 3, i * 3 + 3)
            const { x: px, z } = plan.P(x, y)
            const wide = Math.min(1.6, Math.max(0.55, (h / TREE) * (1 + r() * 0.45)))
            facing.setFromAxisAngle(up, r() * 6.3)
            mesh.setMatrixAt(i, m.compose(lot.set(px, -0.3, z), facing, size.set(wide, h / TREE, wide)))
            mesh.setColorAt(i, color.setScalar(0.72 + r() * 0.4))
        }
    }
    return { group, map }
}

/** Sets the haze so the land is gone into it before it ends, from wherever the camera is. */
export function hazeFor(fog, camera, target) {
    const back = Math.hypot(camera.position.x - target.x, camera.position.z - target.z)
    const end = Math.hypot(camera.position.y, back + LAND * 0.86)
    const near = camera.position.distanceTo(target)
    Object.assign(fog, { far: end, near: near + (end - near) * 0.25 })
}
