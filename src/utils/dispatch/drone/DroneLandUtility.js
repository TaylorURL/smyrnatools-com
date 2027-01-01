import * as THREE from 'three'

import { neighborBuilding } from './DroneBuildingUtility'
import { breather, dice, Kit } from './DroneShapeUtility'
import { groundSurface } from './DroneSurfaceUtility'
import { plantTrees } from './DroneTreeUtility'
import { barge, hooks, pylon, vehicle, wires } from './DroneVehicleUtility'

/** How far the land round a plant runs each way from its middle, in metres. */
export const LAND = 450
/** The land lies this far below the yard's own ground. */
const LOW = -0.3
/** Trees nearer than this to the yard are drawn with every leaf. */
const NEAR = 55
/** The colour the land fades into before it ends. */
export const HAZE = { day: '#d3dce0', night: '#1d242b' }
/** What a road carries, as its data names it: both ways, one way, no traffic, or rails. */
const ROAD = { both: 0, oneWay: 1, quiet: 2, rails: 3 }

async function read(code) {
    const pictures = new THREE.TextureLoader()
    const [map, mask, land] = await Promise.all([
        pictures.loadAsync(`/drone/${code}-land.webp`),
        pictures.loadAsync(`/drone/${code}-mask.webp`),
        fetch(`/drone/${code}-land.json`).then((reply) => reply.json())
    ])
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    mask.flipY = false
    return { ...land, map, mask }
}

/** Something to follow along a road: how long it is, and the place and heading `d` metres from its start. */
function follow(points) {
    const at = [0]
    for (let i = 1; i < points.length; i++)
        at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
    const spot = (d, side = 0) => {
        let i = 1
        while (i < at.length - 1 && at[i] < d) i++
        const [[x, y], [x2, y2]] = [points[i - 1], points[i]]
        const t = (d - at[i - 1]) / (at[i] - at[i - 1] || 1)
        const a = Math.atan2(y2 - y, x2 - x)
        return [x + (x2 - x) * t + Math.sin(a) * side, y + (y2 - y) * t - Math.cos(a) * side, a]
    }
    return { length: at.at(-1), spot }
}
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]])

/** A flat strip along a line, `from` to `to` metres across it, or broken into dashes of `dash` metres with as much again and
 *  half between. */
function strip(points, from, to, up, dash = 0) {
    const { length, spot } = follow(points)
    const at = []
    const long = dash || 6
    for (let d = 0; d < length - 1; d += dash ? dash * 2.5 : long) {
        const [one, two] = [d, Math.min(length, d + long)].map((q) => [spot(q + 0.01, from), spot(q + 0.01, to)])
        const [a, b, c, e] = [...one, ...two].map(([x, y]) => [x, up, -y])
        at.push(...a, ...b, ...c, ...b, ...e, ...c)
    }
    const shape = new THREE.BufferGeometry()
    shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
    shape.setAttribute(
        'normal',
        new THREE.Float32BufferAttribute(
            at.map((_, i) => (i % 3 === 1 ? 1 : 0)),
            3
        )
    )
    return shape
}

/** The roads themselves, over the blur they are from the air: worn asphalt, edge lines, and the line down the middle. */
function pave(k, roads) {
    roads.forEach(([wide, kind, ...flat], i) => {
        if (kind === ROAD.rails) return
        const points = pairs(flat)
        const half = wide / 2
        // A public road is laid over the yard's edge too; a track stops at it
        const up = (kind === ROAD.quiet ? 0.05 : 0.34) + i * 0.012
        k.add('block', strip(points, -half, half, up), { color: kind === ROAD.quiet ? '#a8a398' : '#87888a' })
        if (kind === ROAD.quiet) return
        for (const s of [-1, 1])
            k.add('matte', strip(points, s * (half - 0.55), s * (half - 0.4), up + 0.05), { color: '#dcdbd5' })
        if (kind === ROAD.oneWay || wide > 11) {
            const lanes = Math.max(2, Math.round(wide / 3.8))
            for (let j = 1; j < lanes; j++)
                k.add(
                    'matte',
                    strip(points, -half + (j * wide) / lanes - 0.08, -half + (j * wide) / lanes + 0.08, up + 0.05, 3),
                    { color: '#e6e5df' }
                )
        }
        if (kind === ROAD.both)
            for (const o of [-0.22, 0.08]) k.add('matte', strip(points, o, o + 0.14, up + 0.06), { color: '#d5ab3a' })
    })
}

/** Towers in a line, each turned across it, with the wires between them and on past the land's edge. */
function powerLine(k, towers) {
    if (!towers.length) return
    const sorted = [...towers].sort((a, b) => a[1] - b[1])
    const first = sorted[0],
        last = sorted.at(-1)
    const a = Math.atan2(last[1] - first[1] || 1, last[0] - first[0])
    const deg = (a * 180) / Math.PI
    const all = sorted.map(([x, y]) => [x, y, deg])
    for (const tower of all) pylon(k, tower)
    const on = ([x, y], way) => [x + Math.cos(a) * way * 260, y + Math.sin(a) * way * 260, deg]
    const line = [on(first, -1), ...all, on(last, 1)].map((tower) => hooks(tower))
    for (let i = 1; i < line.length; i++)
        wires(
            k,
            line[i].map((end, j) => [line[i - 1][j], end]),
            0.025,
            0.05
        )
}

/** Sleepers and two steel rails down a track. */
function track(k, flat) {
    const { length, spot } = follow(pairs(flat))
    const piece = (shape, mat, d, side, up, color) => {
        const [x, y, a] = spot(d, side)
        k.add(mat, shape, { at: [x, up, -y], color, rot: [0, a, 0] })
    }
    for (let d = 2; d < length; d += 4) {
        piece(new THREE.BoxGeometry(4.1, 0.12, 3.6), 'grit', d, 0, 0.04, '#8d877d')
        for (const s of [-0.75, 0.75]) piece(new THREE.BoxGeometry(4.05, 0.17, 0.09), 'steel', d, s, 0.3, '#8f8a84')
        for (const q of [0, 1.33, 2.66])
            piece(new THREE.BoxGeometry(0.24, 0.16, 2.5), 'matte', d - 1.3 + q, 0, 0.14, '#5b4d40')
    }
}

/** Trees thinned evenly to `most`, keeping every one near the yard. */
function woods({ pine, tree }, plan, [x0, x1, y0, y1], most, seed) {
    const r = dice(seed)
    const all = []
    for (let i = 0; i < tree.length; i += 3) {
        const [x, y, h] = tree.slice(i, i + 3)
        const off = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1))
        const pineHere = r() < pine * (h > 9 ? 1.15 : 0.5)
        all.push({ h, kind: h < 2.6 ? 'bush' : pineHere ? 'pine' : 'broad', off, x, y })
    }
    const close = all.filter(({ off }) => off < NEAR)
    const rest = all.filter(({ off }) => off >= NEAR)
    const keep = Math.min(1, Math.max(0, most - close.length) / (rest.length || 1))
    const kept = [...close, ...rest.filter(() => r() < keep)]
    return kept.map(({ h, kind, off, x, y }) => ({ ...plan.P(x, y), h, kind, near: off < NEAR, y: LOW }))
}

/** The real ground, water, trees, buildings and roads round one plant, placed in its model's own metres. Only what its
 *  photo or height survey shows is drawn. `view` is the
 *  yard's own edges, and `small` draws fewer things. */
export async function buildLand(code, plan, materials, view, small) {
    const land = await read(code)
    const { map, mask } = land
    const group = new THREE.Group()
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(LAND * 2, LAND * 2).rotateX(-Math.PI / 2),
        groundSurface(new THREE.MeshStandardMaterial({ map, roughness: 0.96 }), {
            clock: materials.clock,
            mask,
            span: LAND * 2
        })
    )
    ground.position.y = LOW
    ground.receiveShadow = true
    group.add(ground)

    const kit = new Kit()
    const rest = breather()
    for (const one of land.box) {
        neighborBuilding(kit, one)
        await rest()
    }
    for (const [x, y, len, a, , color] of land.car) {
        vehicle(kit, [x, y, a], len, color)
        await rest()
    }
    pave(kit, land.road)
    for (const one of land.ship) barge(kit, one)
    powerLine(kit, land.tower)
    await rest()
    for (const [, kind, ...flat] of land.road) if (kind === ROAD.rails) track(kit, flat)
    for (const [name, shape] of Object.entries(kit.done())) {
        await rest()
        const mesh = new THREE.Mesh(shape, materials[name])
        mesh.position.set(plan.ox, LOW, plan.oz)
        mesh.receiveShadow = true
        mesh.castShadow = !small
        group.add(mesh)
    }
    await rest()
    group.add(plantTrees(woods(land, plan, view, small ? 900 : 4600, +code || 1), materials, +code || 1))
    await rest()
    const drop = () => {
        map.dispose()
        mask.dispose()
        ground.material.dispose()
        group.traverse((item) => {
            if (item.userData.shared) item.dispose()
            else item.geometry?.dispose()
        })
    }
    return { drop, group }
}

/** Sets the haze so the land is gone into it before it ends, from wherever the camera is. */
export function hazeFor(fog, camera, target) {
    const back = Math.hypot(camera.position.x - target.x, camera.position.z - target.z)
    const end = Math.hypot(camera.position.y, back + LAND * 0.86)
    const near = camera.position.distanceTo(target)
    Object.assign(fog, { far: end, near: near + (end - near) * 0.3 })
}
