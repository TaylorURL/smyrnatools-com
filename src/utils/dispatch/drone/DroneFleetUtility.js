import * as THREE from 'three'

import { turn } from './DroneCameraUtility'
import { along } from './DroneRouteUtility'
import { rounded } from './DroneShapeUtility'
import { CHUTE, DRUM_AT, DRUM_TILT, truckParts, WHEELS } from './DroneTruckUtility'

const MOST_TRUCKS = 320
/** How fast a drum turns at each stage, in radians a second. */
const SPIN = { loading: 2.6, site: 1.4, slumping: 2.2, ticketed: 0.5, toJob: 0.6 }
/** Stages whose trucks are rolling down the road. */
export const ROLLING = { toJob: true, toPlant: true, transit: true }
const ROAD_SPEED = 7
const UP = new THREE.Vector3(0, 1, 0)

/** A soft dark patch the shape of a truck. */
function shadePicture() {
    const cv = document.createElement('canvas')
    cv.width = 256
    cv.height = 96
    const c = cv.getContext('2d')
    c.filter = 'blur(9px)'
    c.fillStyle = 'rgba(8,10,14,.62)'
    c.fillRect(24, 22, 208, 52)
    return new THREE.CanvasTexture(cv)
}

/** The sharpest a truck turns, in radians for each metre it rolls. */
const TURN_PER_M = 0.5
/** How fast a truck should be going on a leg: its own speed, slower as it starts and stops. */
function pace({ v, run }, { len, shrink, speed = 8 }, dt) {
    const want = Math.min(speed, shrink ? Infinity : Math.sqrt(3.2 * Math.max(0, len - run)) + 0.35)
    return Math.max(0, v + Math.max(-9 * dt, Math.min(4 * dt, want - v)))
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
        this.extras = copies(parts.extras)
        this.drum = copies(parts.drum)
        this.chute = copies(parts.main)
        this.chuteEnd = copies(parts.flip)
        this.wheels = copies(parts.wheel, MOST_TRUCKS * WHEELS.length)
        // The colour of a truck's stage, on the ground under it while it is on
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
        // The dark under a truck, over its stage colour too, which takes no shadow
        this.shades = new THREE.InstancedMesh(
            new THREE.PlaneGeometry(13.4, 4.6).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                depthWrite: false,
                map: shadePicture(),
                polygonOffset: true,
                polygonOffsetFactor: -6,
                transparent: true
            }),
            MOST_TRUCKS
        )
        Object.assign(this.shades, { count: 0, frustumCulled: false, renderOrder: 2 })
        scene.add(this.shades)
    }

    /** The truck with an id, made the first time it is seen. */
    truck(id) {
        if (!this.trucks.has(id))
            this.trucks.set(id, {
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
            })
        return this.trucks.get(id)
    }

    /** Puts a truck straight in its place, with no drive there. */
    settle(truck) {
        if (truck.gone) {
            this.trucks.delete(truck.id)
            return
        }
        const { a, x, z } = truck.slot
        Object.assign(truck, { a, fade: 1, legs: null, v: 0, x, z })
    }

    /** Moves one truck on by `dt` seconds and gives how much of it shows, less than 1 as it comes and goes. */
    advance(truck, dt) {
        truck.fade = Math.min(1, Math.max(0, truck.fade + (truck.gone && !truck.legs ? -dt : dt) * 1.6))
        if (truck.gone && !truck.fade) this.trucks.delete(truck.id)
        if (!truck.legs) {
            const ease = Math.min(1, dt * 1.6)
            truck.a = turn(truck.a, truck.slot.a, ease)
            truck.x += (truck.slot.x - truck.x) * ease
            truck.z += (truck.slot.z - truck.z) * ease
            if (ROLLING[truck.stage] && !this.still) truck.turned += ROAD_SPEED * dt
            return truck.fade
        }
        const leg = truck.legs[0]
        const before = truck.run
        truck.v = pace(truck, leg, dt)
        truck.run += truck.v * dt
        const at = along(leg, truck.run)
        // It turns only as far as it has rolled
        const off = Math.abs(turn(0, at.a - truck.a, 1)) || 1
        const most = (TURN_PER_M * (truck.run - before)) / off
        Object.assign(truck, { a: turn(truck.a, at.a, Math.min(1, dt * 5, most)), x: at.x, z: at.z })
        truck.turned += (truck.run - before) * (leg.back ? -1 : 1)
        const show = leg.shrink ? Math.min(truck.fade, (leg.len - truck.run) / 7) : truck.fade
        if (truck.run >= leg.len) {
            truck.legs.shift()
            truck.run = 0
            if (!!truck.legs[0]?.back !== !!leg.back) truck.v = 0
            if (!truck.legs.length) truck.legs = null
            if (!truck.legs && truck.gone) this.trucks.delete(truck.id)
        }
        return show
    }

    /** Draws every truck of the places in view, yards or the road, with its small fittings while there are few. */
    draw(places, colors, effects, t, dt) {
        const m = new THREE.Matrix4()
        const part = new THREE.Matrix4()
        const shade = new THREE.Matrix4()
        const local = new THREE.Matrix4()
        const at = new THREE.Vector3()
        const facing = new THREE.Quaternion()
        const scale = new THREE.Vector3()
        const color = new THREE.Color()
        const drumSeat = new THREE.Matrix4().makeRotationZ(DRUM_TILT).setPosition(...DRUM_AT)
        const ease = (speed) => Math.min(1, dt * speed)
        this.shown = [...this.trucks.values()].filter((k) => places.get(k.plant)?.group?.visible).slice(0, MOST_TRUCKS)
        const near = this.shown.length < 45
        this.shown.forEach((truck, n) => {
            const place = places.get(truck.plant)
            const show = this.advance(truck, dt)
            const there = !truck.legs
            const s = Math.max(0.001, show) * place.s
            const turning = !this.still && (there || truck.stage === 'toJob') && SPIN[truck.stage]
            // A drum that isn't turning stops with its logo showing.
            const rest = Math.round(truck.spin / (Math.PI * 2)) * Math.PI * 2
            truck.spin += turning ? turning * dt : (rest - truck.spin) * ease(2)
            truck.out += ((there && truck.stage === 'site' ? 1 : 0) - truck.out) * ease(1.4)
            Object.assign(truck, { show, size: s, wx: place.x + truck.x * place.s, wz: place.z + truck.z * place.s })
            m.compose(at.set(truck.wx, 0, truck.wz), facing.setFromAxisAngle(UP, -truck.a), scale.setScalar(s))
            for (const mesh of this.body) mesh.setMatrixAt(n, m)
            if (near) for (const mesh of this.extras) mesh.setMatrixAt(n, m)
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
            part.copy(m).setPosition(truck.wx, 0.12, truck.wz)
            this.shades.setMatrixAt(
                n,
                shade
                    .copy(m)
                    .setPosition(truck.wx - Math.cos(truck.a) * 0.7 * s, 0.14, truck.wz - Math.sin(truck.a) * 0.7 * s)
            )
            if (!truck.on) part.scale(scale.setScalar(0))
            this.pads.setMatrixAt(n, part)
            this.pads.setColorAt(n, color.set(colors[truck.stage] || colors.idle))
            if (!this.still) effects.truck(truck, m, s, t)
        })
        const count = this.shown.length
        for (const mesh of this.extras) {
            mesh.count = near ? count : 0
            mesh.instanceMatrix.needsUpdate = near
        }
        for (const mesh of [...this.body, ...this.drum, ...this.chute, ...this.chuteEnd, this.pads, this.shades]) {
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
