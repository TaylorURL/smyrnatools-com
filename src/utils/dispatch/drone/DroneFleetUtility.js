import * as THREE from 'three'

import { turn } from './DroneCameraUtility'
import { along, drive } from './DroneRouteUtility'
import { rounded } from './DroneShapeUtility'
import { CHUTE, DRUM_AT, DRUM_TILT, truckParts, WHEELS } from './DroneTruckUtility'

const MOST_TRUCKS = 320
/** How fast a drum turns at each stage, in radians a second. */
const SPIN = { loading: 2.6, site: 1.4, slumping: 2.2, ticketed: 0.5, toJob: 0.6 }
/** Stages whose trucks are rolling down the road under the yard. */
export const ROLLING = { toJob: true, toPlant: true, transit: true }
const ROAD_SPEED = 7
const UP = new THREE.Vector3(0, 1, 0)

/** How fast a truck should be going: slower near the end of a leg, and stopped behind one moving just ahead. */
function pace(truck, leg, others, dt) {
    const rush = truck.queue?.length || 0
    const fastest = (leg.back ? 3.4 : leg.len > 160 ? 12 : 8) * (1 + rush * 0.8)
    const blocked =
        !leg.back &&
        others.some((o) => {
            if (o === truck || o.plant !== truck.plant || !o.legs || o.waits) return false
            const dx = o.x - truck.x
            const dz = o.z - truck.z
            const r = Math.hypot(dx, dz)
            return r > 0.1 && r < 17 && (dx * Math.cos(truck.a) + dz * Math.sin(truck.a)) / r > 0.86
        })
    truck.stuck = blocked ? (truck.stuck || 0) + dt : 0
    // Two trucks held up by each other would never move, so a wait is never long.
    truck.waits = blocked && truck.stuck < 7
    const left = leg.shrink ? Infinity : leg.len - truck.run
    const want = truck.waits ? 0 : Math.min(fastest, Math.sqrt(3.2 * Math.max(0, left)) + 0.35)
    const change = Math.max(-9 * dt, Math.min(2.6 * dt * (1 + rush), want - truck.v))
    return Math.max(0, truck.v + change)
}

/** Every truck on show: where each stands or drives, and the copies of the truck model drawn there. */
export class Fleet {
    trucks = new Map()
    shown = []
    constructor(scene, materials, still) {
        this.still = still
        const copies = (parts, count = MOST_TRUCKS) =>
            Object.entries(parts).map(([name, shape]) => {
                const mesh = new THREE.InstancedMesh(shape, materials[name], count)
                mesh.castShadow = mesh.receiveShadow = true
                mesh.frustumCulled = false
                mesh.count = 0
                scene.add(mesh)
                return mesh
            })
        const parts = truckParts()
        this.body = copies(parts.body)
        this.drum = copies(parts.drum)
        this.chute = copies(parts.main)
        this.chuteEnd = copies(parts.flip)
        this.wheels = copies(parts.wheel, MOST_TRUCKS * WHEELS.length)
        // The colour of a truck's stage, on the ground under it
        const pad = new THREE.ShapeGeometry(rounded(14.2, 5.2, 1.3), 8).rotateX(-Math.PI / 2)
        const paint = { opacity: 0.86, polygonOffset: true, polygonOffsetFactor: -4, toneMapped: false }
        this.pads = new THREE.InstancedMesh(
            pad,
            new THREE.MeshBasicMaterial({ transparent: true, ...paint }),
            MOST_TRUCKS
        )
        this.pads.count = 0
        this.pads.frustumCulled = false
        this.pads.renderOrder = 1
        scene.add(this.pads)
    }

    standing(code) {
        return [...this.trucks.values()].filter((t) => t.plant === code && !t.legs).map((t) => t.slot)
    }

    /** Takes one plant's trucks as the board has them. A truck whose stage changed drives to its next place while its
     *  plant is in view, and is simply there when it is not. */
    update(code, trucks, plan, inView) {
        for (const { id, stage } of trucks) {
            let truck = this.trucks.get(id)
            if (truck?.stage === stage && truck.plant === code) continue
            const from = truck?.plant === code ? truck.slot : null
            if (!truck) {
                truck = {
                    a: 0,
                    id,
                    out: 0,
                    run: 0,
                    seed: Number(id.replace(/\D/g, '').slice(-6)) % 97,
                    spin: 0,
                    turned: 0,
                    v: 0,
                    x: 0,
                    z: 0
                }
                this.trucks.set(id, truck)
            }
            Object.assign(truck, { plant: code, slot: null, stage })
            const used = new Set([...this.trucks.values()].filter((t) => t.plant === code).map((t) => t.slot))
            const places = plan.slots[stage] || plan.slots.idle
            const open = places.find((place) => !used.has(place)) || places[places.length - 1]
            // A truck ticketed where it waits stays there.
            truck.slot = stage === 'ticketed' && from?.yard ? from : open
            if (!from || !inView || this.still) this.settle(truck)
            else if (from !== truck.slot) this.send(truck, plan, from, truck.slot)
        }
    }

    keepOnly(ids) {
        for (const id of this.trucks.keys()) if (!ids.has(id)) this.trucks.delete(id)
    }

    settle(truck) {
        const { a, x, z } = truck.slot
        Object.assign(truck, { a, legs: null, queue: null, v: 0, x, z })
    }

    send(truck, plan, from, to) {
        if (truck.legs) {
            truck.queue = [...(truck.queue || []), [from, to]]
            return
        }
        const legs = drive(truck.plant, plan, from, to, this.standing(truck.plant))
        Object.assign(truck, { legs: legs.length ? legs : null, run: 0, v: 0 })
    }

    /** Moves one truck on by `dt` seconds and gives how much of it shows, less than 1 as it comes and goes. */
    advance(truck, plan, dt) {
        if (!truck.legs) {
            const ease = Math.min(1, dt * 6)
            truck.a = turn(truck.a, truck.slot.a, ease)
            truck.x += (truck.slot.x - truck.x) * ease
            truck.z += (truck.slot.z - truck.z) * ease
            if (ROLLING[truck.stage] && !this.still) truck.turned += ROAD_SPEED * dt
            return 1
        }
        const leg = truck.legs[0]
        const before = truck.run
        truck.v = pace(truck, leg, this.shown, dt)
        truck.run += truck.v * dt
        const at = along(leg, truck.run)
        Object.assign(truck, { x: at.x, z: at.z })
        truck.a = before === 0 && leg.grow ? at.a : turn(truck.a, at.a, Math.min(1, dt * 8))
        truck.turned += (truck.run - before) * (leg.back ? -1 : 1)
        const show = Math.min(1, leg.grow ? truck.run / 7 : 1, leg.shrink ? (leg.len - truck.run) / 7 : 1)
        if (truck.run >= leg.len) {
            truck.legs.shift()
            truck.run = 0
            if (!!truck.legs[0]?.back !== !!leg.back) truck.v = 0
            if (!truck.legs.length) {
                truck.legs = null
                const next = truck.queue?.shift()
                if (next) this.send(truck, plan, ...next)
            }
        }
        return show
    }

    /** Draws every truck of the yards in view. */
    draw(yards, colors, effects, t, dt) {
        const m = new THREE.Matrix4()
        const part = new THREE.Matrix4()
        const local = new THREE.Matrix4()
        const at = new THREE.Vector3()
        const facing = new THREE.Quaternion()
        const scale = new THREE.Vector3()
        const color = new THREE.Color()
        const drumSeat = new THREE.Matrix4().makeRotationZ(DRUM_TILT).setPosition(...DRUM_AT)
        const ease = (speed) => Math.min(1, dt * speed)
        this.shown = [...this.trucks.values()].filter((k) => yards.get(k.plant)?.group?.visible).slice(0, MOST_TRUCKS)
        this.shown.forEach((truck, n) => {
            const yard = yards.get(truck.plant)
            const show = this.advance(truck, yard.plan, dt)
            const there = !truck.legs
            const s = Math.max(0.001, show) * yard.s
            const turning = !this.still && (there || truck.stage === 'toJob') && SPIN[truck.stage]
            // A drum that isn't turning stops with its logo showing.
            const rest = Math.round(truck.spin / (Math.PI * 2)) * Math.PI * 2
            truck.spin += turning ? turning * dt : (rest - truck.spin) * ease(2)
            truck.out += ((there && truck.stage === 'site' ? 1 : 0) - truck.out) * ease(1.4)
            Object.assign(truck, { show, size: s, wx: yard.x + truck.x * yard.s, wz: yard.z + truck.z * yard.s })
            m.compose(at.set(truck.wx, 0, truck.wz), facing.setFromAxisAngle(UP, -truck.a), scale.setScalar(s))
            for (const mesh of this.body) mesh.setMatrixAt(n, m)
            part.multiplyMatrices(m, drumSeat).multiply(local.makeRotationX(truck.spin))
            for (const mesh of this.drum) mesh.setMatrixAt(n, part)
            const [first, second] = CHUTE.drive.map((folded, i) => folded + (CHUTE.pour[i] - folded) * truck.out)
            part.copy(m).multiply(local.makeRotationZ(first).setPosition(...CHUTE.at))
            for (const mesh of this.chute) mesh.setMatrixAt(n, part)
            part.multiply(local.makeRotationZ(second).setPosition(CHUTE.len, 0, 0))
            for (const mesh of this.chuteEnd) mesh.setMatrixAt(n, part)
            WHEELS.forEach(([x, z, r, lift], i) => {
                local
                    .makeRotationZ(-truck.turned / 0.6)
                    .scale(scale.setScalar(r))
                    .setPosition(x, 0.545 * r + lift, z)
                part.multiplyMatrices(m, local)
                for (const mesh of this.wheels) mesh.setMatrixAt(n * WHEELS.length + i, part)
            })
            this.pads.setMatrixAt(n, part.copy(m).setPosition(truck.wx, 0.12, truck.wz))
            this.pads.setColorAt(n, color.set(colors[truck.stage] || colors.idle))
            if (!this.still) effects.truck(truck, m, s, t)
        })
        const count = this.shown.length
        for (const mesh of [...this.body, ...this.drum, ...this.chute, ...this.chuteEnd, this.pads]) {
            mesh.count = count
            mesh.instanceMatrix.needsUpdate = true
        }
        for (const mesh of this.wheels) {
            mesh.count = count * WHEELS.length
            mesh.instanceMatrix.needsUpdate = true
        }
        if (this.pads.instanceColor) this.pads.instanceColor.needsUpdate = true
    }

    /** The truck under a ray, or null. */
    under(ray) {
        const meshes = [this.pads, ...this.body, ...this.drum]
        // Kept from the last frame otherwise, before the trucks moved.
        for (const mesh of meshes) mesh.boundingSphere = null
        const hit = ray.intersectObjects(meshes)[0]
        return hit ? this.shown[hit.instanceId]?.id : null
    }
}
