import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

import { overAll, overYard, turn } from './DroneCameraUtility'
import { DroneCanvas } from './DroneCanvasUtility'
import { paintGround, yardOf } from './DroneGroundUtility'
import { buildLand, hazeFor } from './DroneLandUtility'
import { buildModel, texture } from './DroneModelUtility'
import { yardPlan } from './DronePlanUtility'
import { pondSurface } from './DroneSurfaceUtility'
import { YardTraffic } from './DroneTrafficUtility'

/** The space between two plants in All Plants, in metres. */
const GAP = 22
const clamp = (value, most) => Math.max(-most, Math.min(most, value))
/** How far out the camera goes from where it rests, short of the land's edge. */
const FARTHEST = 1.32
/** What someone has turned, leaned and zoomed the camera by, which it then carries on from. */
const untouched = () => ({ az: 0, pan: new THREE.Vector3(), pol: 0, zoom: 1 })

/** The Drone View's three.js scene: every plant as a scale model of its own property, with its trucks where they
 *  really stand. */
export class DroneScene extends DroneCanvas {
    yards = new Map()
    fine = new Map()
    lands = new Set()
    focus = null
    words = true
    own = untouched()
    clock = 0
    path = 'still'
    idleCursor = 'grab'
    constructor(canvas, { inPage, ...options }) {
        super(canvas, { ...options, shadows: options.small ? 2048 : 4096 })
        // Inside a longer page the wheel scrolls that page, and a pinch or Ctrl and the wheel zooms
        if (inPage)
            canvas.addEventListener('wheel', (event) => !event.ctrlKey && event.stopImmediatePropagation(), {
                capture: true
            })
        // The orbit controls are for a mouse, and fingers have their own
        canvas.addEventListener(
            'pointerdown',
            (event) => event.pointerType === 'touch' && event.stopImmediatePropagation()
        )
        const { touchAction } = canvas.style
        this.controls = new OrbitControls(this.camera, canvas)
        canvas.style.touchAction = touchAction
        Object.assign(this.controls, {
            enableDamping: false,
            maxPolarAngle: 1.14,
            minPolarAngle: 0.1,
            rotateSpeed: 0.5,
            zoomSpeed: 0.7
        })
        this.controls.addEventListener('start', () => this.hold(true))
        this.controls.addEventListener('end', () => this.hold(false))
    }

    start(skin, sheet) {
        if (this.stopped) return
        super.start(skin, sheet)
        this.water = pondSurface(
            new THREE.MeshStandardMaterial({
                color: '#3f5f55',
                depthWrite: false,
                envMapIntensity: 0.9,
                opacity: 0.42,
                transparent: true
            }),
            this.materials.clock
        )
        this.traffic = new YardTraffic(this.fleet)
    }

    /** Whether there are plants to draw, in a frame of known size. */
    get standing() {
        return !!this.grid && this.yards.size > 0
    }

    get places() {
        return this.yards
    }

    /** A plant with its model built, which waits until the plant is first looked at. */
    yard(code) {
        const yard = this.yards.get(code)
        if (!yard.group) {
            Object.assign(yard, buildModel(code, yard.plan, this.materials, this.water, this.words))
            yard.group.visible = false
            this.scene.add(yard.group)
        }
        return yard
    }

    /** Lays the real land round a plant, and lets go of the plants' looked at longest ago. */
    surround(code) {
        const yard = this.yard(code)
        this.lands.delete(code)
        this.lands.add(code)
        for (const old of this.lands) {
            if (this.lands.size <= 3) break
            const { group, land } = this.yards.get(old) || {}
            this.lands.delete(old)
            if (!land?.group) continue
            group.remove(land.group)
            land.drop()
            this.yards.get(old).land = null
        }
        if (yard.land) return
        yard.land = {}
        buildLand(code, yard.plan, this.materials, yardOf(code).view, this.small)
            .then((land) => {
                if (this.stopped || !this.lands.has(code)) return land.drop()
                yard.land = land
                land.group.visible = this.focus === code
                yard.group.add(land.group)
            })
            .catch(() => (yard.land = null))
    }

    /** A yard's ground painted finely, for flying close. Only the three used last are kept. */
    sharpen(code) {
        const map = this.fine.get(code) || texture(paintGround(code, this.small ? 2048 : 4096, this.words))
        this.fine.delete(code)
        this.fine.set(code, map)
        for (const [old, oldMap] of this.fine) {
            if (this.fine.size <= 3 || old === this.focus || old === code) continue
            this.fine.delete(old)
            const yard = this.yards.get(old)
            if (yard?.ground.material.map === oldMap) yard.ground.material.map = yard.coarse
            oldMap.dispose()
        }
        return map
    }

    /** Builds a plant ahead of time, so turning to it is quick. */
    prepare(code) {
        if (this.materials && this.yards.has(code) && code !== this.focus) {
            this.surround(code)
            this.renderer.initTexture(this.sharpen(code))
        }
    }

    setWords(on) {
        if (on === this.words) return
        this.words = on
        for (const map of this.fine.values()) map.dispose()
        this.fine.clear()
        for (const [code, yard] of this.yards) {
            if (!yard.group) continue
            yard.coarse.dispose()
            yard.coarse = texture(paintGround(code, 1100, on))
            yard.ground.material.map = code === this.focus ? this.sharpen(code) : yard.coarse
        }
    }

    /** Takes every plant's trucks and standing as the board has them now. */
    setPlants(plants) {
        // The page can hand a new scene its trucks before its pictures are in, and does so again once they are
        if (!this.traffic) return
        const before = this.yards.size
        const codes = new Set(plants.map((p) => p.code))
        for (const { code, flash, trucks } of plants) {
            if (!this.yards.has(code)) this.yards.set(code, { plan: yardPlan(code), s: 1, x: 0, z: 0 })
            const yard = this.yards.get(code)
            yard.flash = flash
            this.traffic.update(
                code,
                trucks,
                yard.plan,
                this.looked && (!this.focus || this.focus === code),
                this.focus
            )
        }
        for (const [code, yard] of this.yards) {
            if (codes.has(code)) continue
            this.traffic.update(code, [], yard.plan, false)
            if (yard.group) this.scene.remove(yard.group)
            this.yards.delete(code)
        }
        if (this.sized && (before !== this.yards.size || codes.size !== before)) {
            this.layout()
            this.look(this.focus)
        }
    }

    /** Sets every plant out in rows that fill the frame, all to one scale, so a bigger property looks bigger. */
    layout() {
        const { clientHeight } = this.canvas
        const codes = [...this.yards.keys()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        const plans = codes.map((code) => this.yards.get(code).plan)
        const pack = (most) => {
            const rows = []
            codes.forEach((code, i) => {
                const { d, w } = plans[i]
                let row = rows.at(-1)
                if (!row || row.w + w > most) rows.push((row = { codes: [], d: 0, w: -GAP }))
                row.codes.push(code)
                row.w += w + GAP
                row.d = Math.max(row.d, d)
            })
            const w = Math.max(...rows.map((row) => row.w))
            const ground = rows.reduce((sum, row) => sum + row.d, 0)
            const back = (gap) => overAll(this.camera, { d: ground + rows.length * gap, w }).dist
            // Room under each row for its plants' names, whatever the zoom
            const metres = (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * back(GAP)) / clientHeight
            const gap = Math.max(GAP, 46 * metres)
            const top = (this.small ? 140 : 56) * metres
            return { d: ground + rows.length * gap + top, far: back(gap), gap, rows, top, w }
        }
        const widest = Math.max(...plans.map((plan) => plan.w))
        let best = { far: Infinity }
        for (let n = 2; n <= codes.length * 2 + 1; n++) {
            const tried = pack((widest + GAP) * (n / 2))
            if (tried.far < best.far) best = tried
        }
        let z = best.top - best.d / 2
        for (const row of best.rows) {
            let x = -row.w / 2
            for (const code of row.codes) {
                const yard = this.yards.get(code)
                const { d, w } = yard.plan
                yard.cell = { s: 1, x: x + w / 2, z: z + row.d - d / 2 }
                x += w + GAP
            }
            z += row.d + best.gap
        }
        this.grid = { d: best.d, w: best.w }
    }

    fit() {
        if (!this.yards.size) return
        this.layout()
        this.look(this.focus)
    }

    /** Goes to one plant, or back out over all of them. */
    look(code) {
        if (!this.traffic) return
        this.focus = this.yards.has(code) ? code : null
        for (const [key, yard] of this.yards) {
            const shown = !this.focus || key === this.focus
            if (shown) this.yard(key)
            if (!yard.group) continue
            Object.assign(yard, this.focus ? { s: 1, x: 0, z: 0 } : yard.cell)
            yard.group.visible = shown
            yard.group.position.set(yard.x, 0, yard.z)
            yard.group.scale.setScalar(yard.s)
            yard.ground.material.map = key === this.focus ? this.sharpen(key) : yard.coarse
        }
        for (const truck of this.fleet.trucks.values()) this.fleet.settle(truck)
        this.looked = true
        if (this.focus) this.surround(this.focus)
        for (const [key, { land }] of this.yards) if (land?.group) land.group.visible = key === this.focus
        this.controls.enablePan = !this.focus
        if (this.looking !== this.focus) {
            this.hold(false)
            Object.assign(this, { clock: 0, letGo: false, own: untouched() })
        }
        Object.assign(this, { looking: this.focus, snap: true })
    }

    under(event) {
        if (this.focus || !this.standing) return super.under(event)
        this.aim(event)
        const at = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3())
        for (const [code, { plan, s, x: px, z: pz }] of this.yards)
            if (at && Math.abs(at.x - px) < (plan.w / 2) * s && Math.abs(at.z - pz) < (plan.d / 2) * s)
                return { plant: code }
        return null
    }

    /** One finger turns the camera round what it looks at, and leans it. */
    drag(dx, dy) {
        if (!this.standing) return
        // All the way across is half way round
        const turned = Math.PI / Math.max(this.canvas.clientWidth, this.canvas.clientHeight)
        const at = this.standpoint()
        at.theta -= dx * turned
        at.phi -= dy * turned
        this.stand(at)
    }

    /** Two fingers zoom, turn and move it all at once, the ground staying under them. */
    pinch({ at: now, from, scale, twist }) {
        if (!this.standing) return
        const held = this.groundAt(from)
        const at = this.standpoint()
        at.radius /= scale
        at.theta += twist
        this.stand(at, false)
        const moved = held && this.groundAt(now)
        if (moved) this.controls.target.add(held.sub(moved).clampLength(0, at.radius))
        this.stand(at)
    }

    /** Where the camera is from what it looks at. */
    standpoint() {
        return new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target))
    }

    /** Puts the camera at `at` from what it looks at, as near, far and low as it may go, and `bounded` to the property. */
    stand(at, bounded = true) {
        const { maxDistance, maxPolarAngle, minDistance, minPolarAngle, target } = this.controls
        at.phi = THREE.MathUtils.clamp(at.phi, minPolarAngle, maxPolarAngle)
        at.radius = THREE.MathUtils.clamp(at.radius, minDistance, maxDistance)
        if (bounded) {
            const view = this.view(this.focus ? at.theta - this.view(0).az : 0)
            const pan = this.within(target.clone().sub(view.target), at.radius / view.dist)
            target.copy(view.target).add(pan)
        }
        this.camera.position.setFromSpherical(at).add(target)
        this.camera.lookAt(target)
        this.camera.updateMatrixWorld()
    }

    /** How far to the side of its own path the camera may look: the nearer it is, the further, and never off the land. */
    within(pan, zoom) {
        const { d, w } = this.focus ? this.yards.get(this.focus).plan : this.grid
        const room = this.focus ? Math.max(0, 1 - zoom) : 1
        return pan.set(clamp(pan.x, (w / 2) * room), 0, clamp(pan.z, (d / 2) * room))
    }

    /** The ground under a point on the canvas, or null when that is sky. */
    groundAt({ x, y }) {
        const { clientHeight, clientWidth } = this.canvas
        this.ray.setFromCamera(new THREE.Vector2((x / clientWidth) * 2 - 1, 1 - (y / clientHeight) * 2), this.camera)
        return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3())
    }

    fly(time, dt) {
        this.steer(dt)
        this.fitDepth()
    }

    /** Where the camera's own path has it now, `round` turned from there. */
    view(round) {
        if (!this.focus) return overAll(this.camera, this.grid)
        return overYard(this.camera, this.yards.get(this.focus).plan, this.path, this.clock, round)
    }

    /** Moves the camera along its path. A drag, pinch or wheel takes it over, and on letting go it carries on from there. */
    steer(dt) {
        const { target } = this.controls
        if (this.holding) {
            const { d, w } = this.grid
            if (!this.focus) target.set(clamp(target.x, w / 2), 0, clamp(target.z, d / 2))
            this.controls.update(dt)
            return
        }
        if (!this.reduced && this.motion !== 'still') {
            this.path = this.motion
            this.clock += dt
        }
        const at = this.standpoint()
        if (this.letGo) {
            const az = at.theta - this.view(0).az
            const view = this.view(az)
            const zoom = at.radius / view.dist
            this.own = { az, pan: this.within(target.clone().sub(view.target), zoom), pol: at.phi - view.pol, zoom }
            this.letGo = false
        }
        const { own } = this
        const view = this.view(own.az)
        Object.assign(this.controls, { maxDistance: view.dist * FARTHEST, minDistance: view.dist * 0.2 })
        const lean = Math.min(this.controls.maxPolarAngle, Math.max(this.controls.minPolarAngle, view.pol + own.pol))
        const dist = view.dist * own.zoom
        const off = Math.abs(turn(0, view.az - at.theta, 1)) + Math.abs(dist / at.radius - 1)
        // A new path is eased onto, never jumped to
        const ease = this.snap || this.reduced || off < 0.02 ? 1 : Math.min(1, dt * 1.6)
        at.theta = turn(at.theta, view.az, ease)
        at.phi += (lean - at.phi) * ease
        at.radius += (dist - at.radius) * ease
        target.lerp(view.target.add(own.pan), this.snap ? 1 : Math.min(1, dt * 1.6))
        this.camera.position.setFromSpherical(at).add(target)
        this.camera.lookAt(target)
        this.snap = false
    }

    /** Fits the clipping range and the shadows to what is in view. */
    fitDepth() {
        const dist = this.camera.position.distanceTo(this.controls.target)
        Object.assign(this.camera, { far: dist * 4 + 800, near: Math.max(4, dist * 0.12) })
        this.camera.updateProjectionMatrix()
        if (this.focus) hazeFor(this.scene.fog, this.camera, this.controls.target)
        else Object.assign(this.scene.fog, { far: 1e5, near: 9e4 })
        const { d, w } = this.focus ? this.yards.get(this.focus).plan : this.grid
        this.shade(Math.hypot(w, d) * 0.52)
    }

    /** Each plant's edge in its row's flash colour, its whole ground too when every plant is in view, and the plant and its loader at work while a truck loads. */
    animate(time, dt) {
        // On the same two-second beat as the rows
        const beat = this.reduced ? 0.6 : 0.5 - 0.5 * Math.cos((time / 1000) * Math.PI)
        for (const [code, yard] of this.yards) {
            if (!yard.group?.visible) continue
            yard.rim.opacity = yard.flash ? 0.45 + beat * 0.55 : 0
            yard.film.opacity = yard.flash && !this.focus ? beat * 0.45 : 0
            if (yard.flash)
                for (const paint of [yard.rim, yard.film]) paint.color.set(yard.flash === 'red' ? '#e0383e' : '#f2b824')
            const loading = (truck) => truck.plant === code && truck.stage === 'loading' && !truck.legs
            const busy = this.fleet.shown.some(loading)
            if (this.reduced) continue
            const standing = this.fleet.shown.filter((truck) => truck.plant === code && !truck.legs)
            yard.loader.move(dt, busy, standing)
            if (busy) this.effects.plant(code, yard, time / 1000)
        }
    }

    tags() {
        const tags = super.tags()
        for (const [key, el] of this.labels) {
            const [kind, id] = key.split('|')
            const yard = kind === 'plant' && this.yards.get(id)
            if (!yard) continue
            const { plan, s, x, z } = yard
            tags.push({ el, x: x - (plan.w / 2) * s, y: -3, z: z + (plan.d / 2) * s + 4 })
        }
        return tags
    }

    stop() {
        super.stop()
        this.controls.dispose()
        for (const map of this.fine.values()) map.dispose()
        for (const yard of this.yards.values()) yard.coarse?.dispose()
    }
}
