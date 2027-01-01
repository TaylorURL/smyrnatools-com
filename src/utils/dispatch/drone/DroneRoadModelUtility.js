import * as THREE from 'three'

import { FONT, grain, sheet } from './DroneGroundUtility'
import { texture } from './DroneModelUtility'
import { roadside } from './DroneRoadsideUtility'
import { box, dice } from './DroneShapeUtility'
import { groundSurface } from './DroneSurfaceUtility'
import { plantTrees } from './DroneTreeUtility'

/** The road to the jobs, in metres from its far edge: how deep it is, where each lane runs, and how much of its width is
 *  road before the job starts. */
export const ROAD = { d: 34, job: 27, plant: 6.5, split: 0.62, transit: 16.8 }
/** The ground carries on this far past each end, so the road never stops in view. */
const PAST = 260
const DASH = 8
const ASPHALT = '#74777a'
const DIRT = '#b9ad94'
const flat = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness })

/** Mown grass close up, which the pasture's picture from the air is too coarse for, over a
 *  plane `across` metres each way. */
export function grass(across) {
    const cv = sheet(512, 512)
    const c = cv.getContext('2d')
    const r = dice(3)
    c.fillStyle = '#7f8d57'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 9000; i++) {
        c.fillStyle = ['#8d9a62', '#727f4b', '#98a06d', '#66744a'][i % 4]
        c.globalAlpha = 0.25 + r() * 0.35
        c.fillRect(r() * 512, r() * 512, 1 + r() * 3, 2 + r() * 5)
    }
    const map = texture(cv)
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.setScalar(across / 34)
    return map
}

/** Ground of one colour with a little grit in it, the same wherever it is laid. */
function ground(color, w, d) {
    const cv = sheet(512, 512)
    const c = cv.getContext('2d')
    c.fillStyle = color
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = c.createPattern(grain(), 'repeat')
    c.fillRect(0, 0, 512, 512)
    const map = texture(cv)
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.set(w / 33, d / 33)
    return groundSurface(new THREE.MeshStandardMaterial({ map, roughness: 0.95 }))
}

/** What traffic leaves on the road and the job's dirt: dark wheel paths, sealed cracks, patches, ruts and mud tracked out. */
function wornRoad(c, w, X) {
    const r = dice(19)
    const wander = (x, y, a, steps, turn, step) =>
        Array.from({ length: steps }, () => {
            const at = [x, y]
            a += (r() - 0.5) * turn
            x += Math.cos(a) * step
            y += Math.sin(a) * step
            return at
        })
    const draw = (points, color, wide) => {
        c.beginPath()
        points.forEach(([x, y]) => c.lineTo(x, y))
        c.strokeStyle = color
        c.lineWidth = wide
        c.stroke()
    }
    c.save()
    c.beginPath()
    c.rect(0, 0, X, ROAD.d)
    c.clip()
    for (const lane of [ROAD.plant, ROAD.transit, ROAD.job])
        for (const side of [-1.05, 1.05])
            for (let n = 0; n < 9; n++) {
                const y = lane + side + (r() - 0.5) * 1.1
                draw(
                    [
                        [0, y],
                        [X * r(), y + r() * 0.3],
                        [X, y]
                    ],
                    `rgba(26,27,29,${0.05 + r() * 0.05})`,
                    0.3 + r() * 0.5
                )
            }
    for (let n = 0; n < X / 11; n++) {
        const [x, y] = [r() * X, 1 + r() * (ROAD.d - 2)]
        if (n % 4 === 0) {
            c.fillStyle = `rgba(30,31,33,${0.22 + r() * 0.16})`
            c.fillRect(x, y, 3 + r() * 7, 1.6 + r() * 2)
        } else draw(wander(x, y, n % 2 ? 1.6 : 0, 14 + r() * 26, 0.7, 0.5), 'rgba(24,24,26,.5)', 0.1 + r() * 0.1)
    }
    c.restore()
    c.save()
    c.beginPath()
    c.rect(X, 0, w - X, ROAD.d)
    c.clip()
    for (let n = 0; n < 26; n++) {
        const y = 2 + r() * (ROAD.d - 4)
        const path = wander(X - 2, y, (r() - 0.5) * 0.5, Math.ceil((w - X) / 1.5) + 4, 0.16, 1.5)
        const tone = n % 4 ? `rgba(74,58,40,${0.05 + r() * 0.08})` : 'rgba(226,212,184,.16)'
        for (const side of [-1, 1])
            draw(
                path.map(([x, up]) => [x, up + side]),
                tone,
                0.4 + r() * 0.25
            )
    }
    c.restore()
    // Mud the trucks bring back onto the road
    for (let n = 0; n < 240; n++) {
        const back = r() * r() * 26
        c.fillStyle = `rgba(160,142,112,${(1 - back / 26) * 0.3 * r()})`
        c.beginPath()
        c.ellipse(X - back, r() * ROAD.d, 0.5 + r() * 2.4, 0.12 + r() * 0.3, 0, 0, 7)
        c.fill()
    }
}

/** The names of the road's lanes, as paint to lay over it. */
function paintNames(w, X) {
    const s = 11
    const cv = sheet(w * s, ROAD.d * s)
    const c = cv.getContext('2d')
    c.scale(s, s)
    wornRoad(c, w, X)
    c.fillStyle = 'rgba(255,255,255,.92)'
    c.textBaseline = 'middle'
    const text = (words, x, y, h) => {
        c.font = `700 ${h * 1.38}px ${FONT}`
        c.fillText(words, x, y)
    }
    text('TO JOB  →', 5, ROAD.job, 4.8)
    text('INTERNAL TRANSIT  →', 5, ROAD.transit, 3.4)
    c.textAlign = 'right'
    text('←  TO PLANT', X - 5, ROAD.plant, 4.8)
    c.textAlign = 'center'
    c.translate(X + 8, ROAD.d / 2)
    c.rotate(-Math.PI / 2)
    text('ON SITE', 0, 0, 4.8)
    return new THREE.MeshStandardMaterial({ depthWrite: false, map: texture(cv), roughness: 0.9, transparent: true })
}

/** Trees standing back from the road on its far side, which is up as a yard is measured. */
function verge(w, materials) {
    const r = dice(7)
    const trees = []
    for (let x = -w / 2 - 60; x < w / 2 + 60; x += 5 + r() * 7) {
        const pine = r() < 0.3
        const h = pine ? 11 + r() * 7 : 7 + r() * 6
        trees.push({ h, kind: pine ? 'pine' : 'broad', near: true, x, y: -0.3, z: -ROAD.d / 2 - 17 - r() * 34 })
        if (r() < 0.6)
            trees.push({
                h: 1 + r() * 1.4,
                kind: 'bush',
                near: true,
                x: x + r() * 5,
                y: -0.3,
                z: -ROAD.d / 2 - 15 - r() * 6
            })
    }
    // Long grass the mower misses, thickest at the shoulder, and none on the job's dirt
    for (let i = 0; i < w * 9; i++) {
        const back = r() * r() * 34
        const front = r() < 0.3
        const x = -w / 2 - 50 + r() * (front || back > 12 ? w + 100 : w * ROAD.split + 48)
        if (front && x > -w / 2 + w * ROAD.split - 2) continue
        trees.push({
            h: 0.5 + r() * 0.7,
            kind: 'tuft',
            near: false,
            x,
            y: -0.3,
            z: front ? ROAD.d / 2 + 3 + back * 0.4 : -ROAD.d / 2 - 3.4 - back - (x > -w / 2 + w * ROAD.split ? 2 : 0)
        })
    }
    return plantTrees(trees, materials, 7)
}

/** The road's whole model, its middle at the middle of the scene: lanes with moving dashes, and the day's pour. */
export function buildRoad({ X, pad, w }, materials) {
    const group = new THREE.Group()
    const add = (shape, material, x, y, z) => {
        const mesh = new THREE.Mesh(shape, material)
        mesh.position.set(x, y, z)
        mesh.receiveShadow = true
        group.add(mesh)
        return mesh
    }
    const far = -ROAD.d / 2
    const lay = (wide, deep, color, x, y) =>
        add(new THREE.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), ground(color, wide, deep), x, y, 0)
    const edge = -w / 2 + X
    const road = X + PAST
    const site = w - X + PAST
    lay(road, ROAD.d + 4.4, '#a49d8c', edge - road / 2, -0.015)
    lay(road, ROAD.d, ASPHALT, edge - road / 2, 0)
    lay(site, ROAD.d + 26, DIRT, edge + site / 2, -0.02)
    for (const z of [1.3, ROAD.d - 1.3]) add(box(road, 0.02, 0.3), flat('#f2f2ee'), edge - road / 2 - 1, 0.01, far + z)
    add(new THREE.PlaneGeometry(w, ROAD.d).rotateX(-Math.PI / 2), paintNames(w, X), 0, 0.03, 0)
    group.add(verge(w, materials))

    const count = Math.floor((X + 60) / DASH)
    const dashes = [
        [11.7, 1],
        [22, -1]
    ].map(([z, dir]) => {
        const mesh = new THREE.InstancedMesh(box(4.4, 0.03, 0.34), flat('#f0c23c', 0.8), count)
        mesh.receiveShadow = true
        mesh.frustumCulled = false
        mesh.userData = { dir, slid: 0, x: -w / 2 - 60, z: far + z }
        return mesh
    })

    // The day's pour: forms and steel, with concrete filling them by the share of yards gone
    const left = -w / 2 + X + 16
    const z = far + 17.1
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
    const long = new THREE.InstancedMesh(box(wide, 0.06, 0.08).translate(wide / 2, 0, 0), flat('#6c4a3a'), 5)
    for (let i = 0; i < 5; i++) long.setMatrixAt(i, new THREE.Matrix4().setPosition(left, 0.4, z - 1.8 + i * 0.9))
    group.add(bars, long, ...dashes, roadside({ deep: ROAD.d, edge, pour: [left, left + wide, z], w }, materials))
    return { dashes, fill, fillWidth: wide, group }
}

/** Slides a line of dashes under the trucks rolling beside it, `speed` metres a second. */
export function rollRoad(mesh, speed, dt) {
    const { dir, x, z } = mesh.userData
    const length = mesh.count * DASH
    mesh.userData.slid = (mesh.userData.slid + dir * speed * dt + length) % length
    const at = new THREE.Matrix4()
    for (let i = 0; i < mesh.count; i++)
        mesh.setMatrixAt(i, at.makeTranslation(x + ((i * DASH + mesh.userData.slid) % length), 0.03, z))
    mesh.instanceMatrix.needsUpdate = true
}
