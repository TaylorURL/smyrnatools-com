import * as THREE from 'three'

import { rigsOf } from './DroneBatchPlantUtility'
import { yardOf } from './DroneGroundUtility'
import { noise } from './DroneShapeUtility'
import { CHUTE, personParts } from './DroneTruckUtility'

const MOST_GRAINS = 7000
const MOST_PEOPLE = 400
const MIX = ['#a9a498', '#c9b07f', '#8b8d8f', '#d8d6cf']
const matrix = new THREE.Matrix4()
const tint = new THREE.Color()
const point = new THREE.Vector3()
const spread = (i) => noise(i) - 0.5

/** What trucks do at each stage, drawn as loose grains, puffs of dust and people: rock, sand and cement dropping in
 *  under the plant, water going in at the slump stand, concrete running down the chute on a job. */
export class StageEffects {
    constructor(scene, material) {
        const specks = (options) => {
            const mesh = new THREE.InstancedMesh(
                new THREE.IcosahedronGeometry(1, 1),
                new THREE.MeshStandardMaterial({ roughness: 0.8, ...options }),
                MOST_GRAINS
            )
            mesh.frustumCulled = false
            mesh.count = 0
            scene.add(mesh)
            return mesh
        }
        this.grains = specks({})
        this.grains.castShadow = true
        this.dust = specks({ depthWrite: false, opacity: 0.2, transparent: true })
        this.people = new THREE.InstancedMesh(personParts().matte, material, MOST_PEOPLE)
        this.people.castShadow = true
        this.people.frustumCulled = false
        scene.add(this.people)
        this.all = [this.grains, this.dust, this.people]
        this.begin()
    }

    begin() {
        for (const mesh of this.all) mesh.used = 0
    }

    end() {
        for (const mesh of this.all) {
            mesh.count = mesh.used
            mesh.instanceMatrix.needsUpdate = true
            if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
        }
    }

    speck(mesh, at, r, color) {
        if (mesh.used >= MOST_GRAINS) return
        mesh.setMatrixAt(mesh.used, matrix.makeScale(r, r, r).setPosition(at))
        mesh.setColorAt(mesh.used++, tint.set(color))
    }

    /** Someone standing at a spot measured from a truck. */
    person(truckMatrix, x, y, z, yaw) {
        if (this.people.used >= MOST_PEOPLE) return
        this.people.setMatrixAt(
            this.people.used++,
            matrix.makeRotationY(yaw).setPosition(x, y, z).premultiply(truckMatrix)
        )
    }

    /** One truck's effects for this frame. `m` places the truck, `size` is its scale and `t` the time in seconds. */
    truck(truck, m, size, t) {
        const at = (x, y, z) => point.set(x, y, z).applyMatrix4(m)
        if (truck.legs) {
            if (truck.slot?.yard && truck.v > 2) this.dustTrail(truck, at, size, t)
        } else if (truck.stage === 'loading' && truck.slot.kind === 'load') this.load(at, size, t)
        else if (truck.stage === 'slumping' && truck.slot.kind === 'slump') this.slump(truck, m, at, size, t)
        else if (truck.stage === 'site' && truck.out > 0.9) this.pour(truck, m, at, size, t)
    }

    dustTrail(truck, at, size, t) {
        for (let i = 0; i < 9; i++) {
            const q = (t * 0.55 + i / 9 + truck.seed * 0.1) % 1
            const r = (0.3 + q * 1.1) * size * Math.sin(q * Math.PI)
            this.speck(this.dust, at(-5 - q * 7, 0.5 + q * 1.4, spread(i + truck.seed) * 3.2), r, '#d8cfbd')
        }
    }

    load(at, size, t) {
        for (let i = 0; i < 70; i++) {
            const q = (t * 1.9 + noise(i)) % 1
            const w = (0.24 + q * 0.14) * 2
            const where = at(3.72 + spread(i + 7) * w, 4.9 - q * q * 1.1, spread(i + 31) * w)
            this.speck(this.grains, where, (0.07 + noise(i + 3) * 0.06) * size, MIX[i % 4])
        }
        for (let i = 0; i < 10; i++) {
            const q = (t * 0.4 + i / 10) % 1
            const a = noise(i + 11) * 6.3
            const where = at(3.72 + Math.cos(a) * q * 1.9, 4.1 + q * 1.5, Math.sin(a) * q * 1.9)
            this.speck(this.dust, where, (0.3 + q * 0.8) * size * Math.sin(q * Math.PI), '#eeece6')
        }
    }

    slump(truck, m, at, size, t) {
        this.person(m, 3.1, 2.76, 3.4, Math.PI / 2 + Math.cos(t * 1.3 + truck.seed) * 0.05)
        for (let i = 0; i < 46; i++) {
            const q = (t * 1.5 + noise(i)) % 1
            const j = spread(i + 5) * 0.3 * q
            const where = at(3.25 + 0.5 * q + j, 3.9 + 1.3 * q - 1.35 * q * q, 3 - 2.9 * q + j)
            this.speck(this.grains, where, (0.045 + q * 0.03) * size, '#9fd0ea')
        }
        for (let i = 0; i < 26; i++) {
            const q = (t * 1.1 + noise(i + 60)) % 1
            const side = (i % 2 ? 1 : -1) * (1.15 + noise(i + 9) * 0.2)
            this.speck(this.grains, at(-5 + noise(i) * 9, 1.6 - 1.5 * q * q, side), 0.04 * size, '#a9cfe0')
        }
    }

    pour(truck, m, at, size, t) {
        const [first, second] = CHUTE.pour
        const [hx, hy] = CHUTE.at
        const ex = hx + Math.cos(first) * CHUTE.len
        const ey = hy + Math.sin(first) * CHUTE.len
        const fx = ex + Math.cos(first + second) * 1.9
        const fy = ey + Math.sin(first + second) * 1.9
        // Out of the hopper, down both lengths of the chute, then off the end
        const path = [
            [0, 3.75, 3.5],
            [0.15, hx + 0.15, hy - 0.25],
            [0.48, ex, ey - 0.25],
            [0.78, fx, fy - 0.25],
            [1, fx + 0.35, 0.6]
        ]
        for (let i = 0; i < 90; i++) {
            const q = (t * 0.42 + noise(i)) % 1
            const k = path.findIndex(([when]) => when > q)
            const [t0, x0, y0] = path[k - 1]
            const [t1, x1, y1] = path[k]
            const u = (q - t0) / (t1 - t0)
            const drop = k === path.length - 1 ? u * u : u
            const where = at(x0 + (x1 - x0) * u, y0 + (y1 - y0) * drop, spread(i + 3) * 0.44)
            this.speck(this.grains, where, (0.13 + noise(i + 40) * 0.07) * size, i % 3 ? '#9c9d9b' : '#8a8b8a')
        }
        const sway = Math.sin(t * 2.1 + truck.seed) * 0.3
        this.person(m, 8.1 + sway * 0.5, 0.35, -1.9, -Math.PI * 0.55 + sway * 0.3)
        if (truck.seed % 2) this.person(m, 9.1, 0.35, 1.7 + sway * 0.4, Math.PI * 0.6)
    }

    /** A plant at work while a truck loads: rock and sand riding its belts and dropping through its bins, cement dust off
     *  its silos, and what its loader digs and tips. */
    plant(code, yard, t) {
        const { ox, oz } = yard.plan
        const Y = yardOf(code)
        const at = (x, y, up) => point.set(yard.x + (x + ox) * yard.s, up * yard.s, yard.z + (oz - y) * yard.s)
        for (const [ax, ay, low, bx, by, high] of rigsOf(Y, 'belt')) {
            const long = Math.hypot(bx - ax, by - ay)
            const n = Math.round(Math.min(320, long * 13))
            for (let i = 0; i < n; i++) {
                const q = (t * (2.4 / long) + i / n) % 1
                const where = at(
                    ax + (bx - ax) * q + spread(i) * 0.5,
                    ay + (by - ay) * q + spread(i + 9) * 0.5,
                    low + 0.2 + (high - low) * q + noise(i + 4) * 0.1
                )
                this.speck(this.grains, where, (0.06 + noise(i + 2) * 0.07) * yard.s, MIX[(i >> 2) % 3])
            }
            // Off the end of the belt
            for (let i = 0; i < 40; i++) {
                const q = (t * 1.5 + noise(i + 70)) % 1
                const out = 0.25 + q * 0.5
                const where = at(
                    bx + ((bx - ax) / long) * out + spread(i) * 0.5,
                    by + ((by - ay) / long) * out + spread(i + 9) * 0.5,
                    high + 0.15 - q * q * 1.7
                )
                this.speck(this.grains, where, 0.09 * yard.s, MIX[i % 3])
            }
        }
        for (const [x, y, len, , deg, n, top] of rigsOf(Y, 'bins')) {
            // One gate open at a time, onto the weigh belt under the bins
            const open = Math.floor(t / 4) % n
            const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
            const gate = -len / 2 + ((open + 0.5) * len) / n
            const low = top - 4
            for (let i = 0; i < 90; i++) {
                const q = (t * 0.55 + noise(i)) % 1
                const falls = q < 0.25
                const u = falls ? gate + spread(i) * 0.5 : gate + ((q - 0.25) / 0.75) * (len / 2 - gate)
                const v = spread(i + 21) * 0.6
                const up = falls ? low - q * 3 : low - 0.78
                this.speck(this.grains, at(x + u * c - v * s, y + u * s + v * c, up), 0.13 * yard.s, MIX[open % 4])
            }
        }
        for (const [x, y, r, top] of rigsOf(Y, 'silo').slice(0, 2))
            for (let i = 0; i < 7; i++) {
                const q = (t * 0.22 + i / 7) % 1
                const where = at(x + r * 0.25 + q * 2.6, y + spread(i) * 1.4, top + 0.6 + q * 1.5)
                this.speck(this.dust, where, (0.25 + q * 1.1) * Math.sin(q * Math.PI) * yard.s, '#f1efea')
            }
        const spill = yard.loader?.spill()
        if (!spill) return
        for (let i = 0; i < 170 && spill.tipping; i++) {
            const q = (t * 1.3 + noise(i)) % 1
            const where = point.copy(spill.at)
            where.x += spread(i + 3) * 1.5
            where.z += spread(i + 17) * 1.5
            where.y -= q * q * 1.5
            this.speck(this.grains, where, (0.05 + noise(i + 5) * 0.05) * yard.s, spill.color)
        }
        for (let i = 0; i < 8; i++) {
            const q = (t * 0.5 + i / 8) % 1
            const where = point.copy(spill.at)
            where.x += spread(i) * 3 * q
            where.z += spread(i + 8) * 3 * q
            where.y += q * 1.3
            this.speck(this.dust, where, (0.35 + q * 0.9) * Math.sin(q * Math.PI) * yard.s, '#d9cfba')
        }
    }
}
