import * as THREE from 'three'

import { neighborBuilding } from './DroneBuildingUtility'
import { breather, dice, Kit } from './DroneShapeUtility'
import { groundSurface } from './DroneSurfaceUtility'
import { plantTrees } from './DroneTreeUtility'
import { barge, hooks, pylon, streetPole, vehicle, wires } from './DroneVehicleUtility'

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

/** Poles and their wires along the widest two-way road or two, clear of the yard and the other roads. */
function poles(k, roads, clear) {
    const lines = roads.filter(([, kind]) => kind === ROAD.both).slice(0, 3)
    for (const [wide, , ...flat] of lines) {
        const { length, spot } = follow(pairs(flat))
        let last = null
        for (let d = 14, n = 0; d < length - 8; d += 42, n++) {
            const [x, y, a] = spot(d, wide / 2 + 3.4)
            if (Math.abs(x) > LAND - 20 || Math.abs(y) > LAND - 20 || !clear(x, y)) {
                last = null
                continue
            }
            const deg = (a * 180) / Math.PI
            streetPole(k, [x, y, deg], 10.5, n % 4 === 1)
            const ends = [-1.05, 0, 1.05].map((s) => [x + Math.sin(a) * s, y - Math.cos(a) * s, 10.2])
            if (last)
                wires(
                    k,
                    ends.map((end, i) => [last[i], end])
                )
            last = ends
        }
    }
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

const TRAFFIC = [
    [4.6, '#eceded'],
    [4.6, '#33373c'],
    [5.9, '#8c1c22'],
    [5.9, '#b9bec3'],
    [4.6, '#3c536f'],
    [17, '#e9e9e6'],
    [9, '#c9c4b6']
]
/** Cars and lorries that pass on the roads round a yard. Gives a function that moves them on by `dt` seconds. */
function passing(group, roads, plan, materials, most) {
    const lanes = roads.flatMap(([wide, kind, ...flat]) => {
        if (kind > ROAD.oneWay) return []
        const points = pairs(flat)
        const side = wide / 4
        if (kind === ROAD.oneWay) return [-side, side].map((s) => ({ ...follow(points), fast: 24, side: s }))
        return [points, [...points].reverse()].map((way) => ({ ...follow(way), fast: 15, side }))
    })
    const total = lanes.reduce((sum, { length }) => sum + length, 0)
    const count = Math.min(most, Math.round(total / 75))
    if (!count) return () => {}
    const cars = []
    for (const lane of lanes) {
        const n = Math.round((count * lane.length) / total)
        for (let i = 0; i < n; i++)
            cars.push({
                d: ((i + 0.3 + 0.5 * Math.sin(i * 9)) / n) * lane.length,
                lane,
                make: cars.length % TRAFFIC.length
            })
    }
    const sets = TRAFFIC.map(([len, color], make) => {
        const mine = cars.filter((one) => one.make === make)
        const k = new Kit()
        vehicle(k, [make, 3, 0], len, color)
        const meshes = Object.entries(k.done()).map(([name, shape]) => {
            const mesh = new THREE.InstancedMesh(shape, materials[name], Math.max(1, mine.length))
            Object.assign(mesh, { castShadow: true, count: mine.length, frustumCulled: false })
            group.add(mesh)
            return mesh
        })
        return { make, meshes, mine }
    })
    const m = new THREE.Matrix4()
    const set = new THREE.Matrix4()
    return (dt) => {
        for (const { make, meshes, mine } of sets) {
            mine.forEach((one, i) => {
                const { fast, length, side, spot } = one.lane
                one.d = (one.d + fast * dt) % length
                const [x, y, a] = spot(one.d, side)
                const { x: px, z } = plan.P(x, y)
                // Its own model sits a little off the middle, where it was made
                m.makeRotationY(a)
                    .setPosition(px, LOW, z)
                    .multiply(set.makeTranslation(-make, 0, 3))
                for (const mesh of meshes) mesh.setMatrixAt(i, m)
            })
            for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true
        }
    }
}

/** Trees thinned evenly to `most`, keeping every one near the yard, with low growth along the edge of the woods. */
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
    const under = close
        .filter(({ h }) => h > 5 && r() < 0.45)
        .map(({ off, x, y }) => ({
            h: 1.2 + r() * 1.4,
            kind: 'bush',
            off,
            x: x + (r() - 0.5) * 7,
            y: y + (r() - 0.5) * 7
        }))
    return [...kept, ...under].map(({ h, kind, off, x, y }) => ({ ...plan.P(x, y), h, kind, near: off < NEAR, y: LOW }))
}

/** The real ground, water, trees, buildings and roads round one plant, placed in its model's own metres. `view` is the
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

    const [x0, x1, y0, y1] = view
    const inYard = (x, y, room = 0) => x > x0 - room && x < x1 + room && y > y0 - room && y < y1 + room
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
    const near = ([w, d]) => Math.hypot(w, d) / 2
    const clear = (x, y) =>
        !inYard(x, y, 4) && !land.box.some(([bx, by, w, d]) => Math.hypot(x - bx, y - by) < near([w, d]) * 0.8)
    poles(kit, land.road, clear)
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
    const move = passing(group, land.road, plan, materials, small ? 14 : 34)
    move(0)
    const drop = () => {
        map.dispose()
        mask.dispose()
        ground.material.dispose()
        group.traverse((item) => {
            if (item.userData.shared) item.dispose()
            else item.geometry?.dispose()
        })
    }
    return { drop, group, move }
}

/** Sets the haze so the land is gone into it before it ends, from wherever the camera is. */
export function hazeFor(fog, camera, target) {
    const back = Math.hypot(camera.position.x - target.x, camera.position.z - target.z)
    const end = Math.hypot(camera.position.y, back + LAND * 0.86)
    const near = camera.position.distanceTo(target)
    Object.assign(fog, { far: end, near: near + (end - near) * 0.3 })
}
