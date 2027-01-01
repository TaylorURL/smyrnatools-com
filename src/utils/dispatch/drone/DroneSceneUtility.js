import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

import { overAll, overYard, turn } from './DroneCameraUtility'
import { Fleet, ROLLING } from './DroneFleetUtility'
import { loadDronePictures, paintGround } from './DroneGroundUtility'
import { placeLabels } from './DroneLabelUtility'
import { buildLand, HAZE, hazeFor } from './DroneLandUtility'
import { buildModel, rollRoad, texture } from './DroneModelUtility'
import { yardPlan } from './DronePlanUtility'
import { StageEffects } from './DroneStageUtility'
import { droneMaterials, truckPaint } from './DroneTruckPaintUtility'

/** The space between two plants in All Plants, in metres. */
const GAP = 22
const clamp = (value, most) => Math.max(-most, Math.min(most, value))
/** How long the camera stays where someone left it before it drifts again. */
const HOLD_MS = 9000
/** What a slower computer draws with, a step at a time: how sharp, and how many frames share one set of shadows. */
const EASE = [
    { ratio: 2, shadows: 1 },
    { ratio: 1, shadows: 2 },
    { ratio: 0.8, shadows: 6 }
]
const SLOW = 1 / 26
const LIGHT = { day: ['#ffeed6', 2.9, 0.42], night: ['#b9cdf2', 1.25, 0.24] }

/** The Drone View's three.js scene: every plant as a scale model of its own property, with its trucks at their stages. */
export class DroneScene {
    labels = new Map()
    yards = new Map()
    fine = new Map()
    lands = new Set()
    focus = null
    motion = 'sweep'
    words = true
    held = 0
    level = 0
    slow = 0
    count = 0
    seen = true
    constructor(canvas, { inPage, onPick, reduced, small }) {
        Object.assign(this, { canvas, inPage, onPick, reduced, small })
        this.colors = {}
        this.renderer = new THREE.WebGLRenderer({
            alpha: true,
            antialias: true,
            canvas,
            powerPreference: 'high-performance'
        })
        this.renderer.toneMapping = THREE.NeutralToneMapping
        this.renderer.shadowMap.enabled = true
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
        this.scene = new THREE.Scene()
        const room = new THREE.PMREMGenerator(this.renderer)
        this.scene.environment = room.fromScene(new RoomEnvironment(), 0.03).texture
        room.dispose()
        this.sun = new THREE.DirectionalLight()
        this.sun.position.set(330, 560, 330)
        this.sun.castShadow = true
        this.sun.shadow.mapSize.setScalar(small ? 2048 : 4096)
        Object.assign(this.sun.shadow, { bias: -0.0005, normalBias: 0.12, radius: 2.5 })
        this.scene.background = new THREE.Color()
        this.scene.fog = new THREE.Fog('#fff', 1, 1e5)
        // Pasture under every plant at once, where each one's own surroundings would run into the next
        this.field = new THREE.Mesh(
            new THREE.PlaneGeometry(16000, 16000).rotateX(-Math.PI / 2),
            new THREE.MeshStandardMaterial({ roughness: 1 })
        )
        this.field.material.map = new THREE.TextureLoader().load('/drone/field.jpg')
        Object.assign(this.field.material.map, {
            anisotropy: 8,
            colorSpace: THREE.SRGBColorSpace,
            wrapS: THREE.MirroredRepeatWrapping,
            wrapT: THREE.MirroredRepeatWrapping
        })
        // A metre to a pixel, each copy a mirror of the last so no seam shows
        this.field.material.map.repeat.set(16000 / 225, 16000 / 530)
        this.field.position.y = -0.6
        this.field.receiveShadow = true
        this.scene.add(this.sun, this.sun.target, this.field)
        this.camera = new THREE.PerspectiveCamera(24, 1, 5, 6000)
        this.camera.position.set(0, 400, 400)
        this.controls = new OrbitControls(this.camera, canvas)
        Object.assign(this.controls, {
            dampingFactor: 0.08,
            enableDamping: true,
            maxPolarAngle: 1.14,
            minPolarAngle: 0.1,
            rotateSpeed: 0.5,
            zoomSpeed: 0.7
        })
        // On a phone one finger scrolls the page, and two turn the model.
        if (small) {
            this.controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE }
            canvas.style.touchAction = 'pan-y'
        } else this.controls.enableZoom = true
        this.controls.addEventListener('start', () => (this.held = Infinity))
        this.controls.addEventListener('end', () => (this.held = performance.now() + HOLD_MS))
        this.ray = new THREE.Raycaster()
        this.listen()
        this.ready = Promise.all([truckPaint(), loadDronePictures()]).then(([[skin, sheet]]) => this.start(skin, sheet))
    }

    listen() {
        let down = null
        // Inside a longer page the wheel scrolls that page, and a pinch or Ctrl and the wheel zooms
        if (this.inPage)
            this.canvas.addEventListener('wheel', (event) => !event.ctrlKey && event.stopImmediatePropagation(), {
                capture: true
            })
        this.canvas.addEventListener('pointerdown', (event) => (down = event))
        this.canvas.addEventListener('pointerup', (event) => {
            const moved = down && Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY)
            if (moved !== null && moved < 6) this.onPick(this.under(event))
        })
        this.canvas.addEventListener('pointermove', (event) => {
            if (event.pointerType === 'mouse' && !event.buttons)
                this.canvas.style.cursor = this.under(event) ? 'pointer' : 'grab'
        })
    }

    start(skin, sheet) {
        if (this.stopped) return
        this.materials = droneMaterials(skin, sheet)
        this.water = new THREE.MeshStandardMaterial({
            color: '#3c6163',
            depthWrite: false,
            envMapIntensity: 0.55,
            metalness: 0.1,
            opacity: 0.07,
            roughness: 0.22,
            transparent: true
        })
        this.fleet = new Fleet(this.scene, this.materials, this.reduced)
        this.effects = new StageEffects(this.scene, this.materials.matte)
        this.last = performance.now()
        this.renderer.setAnimationLoop((time) => this.frame(time))
    }

    /** The stage colours, and a daylight or evening light to match the theme. */
    setTheme(colors, dark) {
        this.colors = colors
        const [color, sun, sky] = dark ? LIGHT.night : LIGHT.day
        this.sun.color.set(color)
        this.sun.intensity = sun
        this.scene.environmentIntensity = sky
        this.scene.background.set(dark ? HAZE.night : HAZE.day)
        this.scene.fog.color.copy(this.scene.background)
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
            land.map.dispose()
            land.group.traverse((item) => item.geometry?.dispose())
            this.yards.get(old).land = null
        }
        if (yard.land) return
        yard.land = {}
        buildLand(code, yard.plan, this.materials, this.small ? 500 : 1400)
            .then((land) => {
                if (this.stopped || !this.lands.has(code)) return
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
        const before = this.yards.size
        const ids = new Set()
        for (const { code, done, flash, off, trucks } of plants) {
            if (!this.yards.has(code)) this.yards.set(code, { plan: yardPlan(code), s: 1, x: 0, z: 0 })
            const yard = this.yards.get(code)
            Object.assign(yard, { done, flash, off })
            this.fleet.update(code, trucks, yard.plan, this.focus === code)
            for (const { id } of trucks) ids.add(id)
        }
        this.fleet.keepOnly(ids)
        const codes = new Set(plants.map((p) => p.code))
        for (const [code, yard] of this.yards) {
            if (codes.has(code)) continue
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

    resize(width, height) {
        if (!width || !height) return
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.small ? 1.75 : 2, EASE[this.level].ratio))
        this.renderer.setSize(width, height, false)
        this.camera.aspect = width / height
        this.sized = true
        if (this.yards.size) {
            this.layout()
            this.look(this.focus)
        }
    }

    /** Goes to one plant, or back out over all of them. */
    look(code) {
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
        for (const truck of this.fleet.trucks.values())
            if (truck.legs && truck.plant !== this.focus) this.fleet.settle(truck)
        if (this.focus) this.surround(this.focus)
        for (const [key, { land }] of this.yards) if (land?.group) land.group.visible = key === this.focus
        this.field.visible = !this.focus
        this.controls.enablePan = !this.focus
        Object.assign(this, { held: 0, since: performance.now(), snap: true })
    }

    under(event) {
        if (!this.grid) return null
        const box = this.canvas.getBoundingClientRect()
        const x = ((event.clientX - box.left) / box.width) * 2 - 1
        const y = 1 - ((event.clientY - box.top) / box.height) * 2
        this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera)
        if (this.focus) {
            const truck = this.fleet.under(this.ray)
            return truck ? { truck } : null
        }
        const at = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3())
        for (const [code, { plan, s, x: px, z: pz }] of this.yards)
            if (at && Math.abs(at.x - px) < (plan.w / 2) * s && Math.abs(at.z - pz) < (plan.d / 2) * s)
                return { plant: code }
        return null
    }

    fly(time, dt) {
        if (time < this.held) {
            const { target } = this.controls
            const { d, w } = this.focus ? { d: 0, w: 0 } : this.grid
            if (!this.focus) target.set(clamp(target.x, w / 2), 0, clamp(target.z, d / 2))
            this.controls.update(dt)
            return
        }
        const motion = this.reduced ? 'still' : this.motion
        const view = this.focus
            ? overYard(this.camera, this.yards.get(this.focus).plan, motion, (time - this.since) / 1000)
            : overAll(this.camera, this.grid)
        const { target } = this.controls
        // Close enough, and never so far or so low that the land's edge shows
        Object.assign(this.controls, { maxDistance: view.dist * 1.15, minDistance: view.dist * 0.2 })
        const at = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(target))
        const off = Math.abs(turn(0, view.az - at.theta, 1)) + Math.abs(view.dist / at.radius - 1)
        // After someone lets go, it settles back onto its path instead of jumping to it.
        const ease = this.snap || this.reduced || off < 0.02 ? 1 : Math.min(1, dt * 1.6)
        at.theta = turn(at.theta, view.az, ease)
        at.phi += (view.pol - at.phi) * ease
        at.radius += (view.dist - at.radius) * ease
        target.lerp(view.target, ease)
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
        const half = Math.hypot(w, d) * 0.52
        const shadow = this.sun.shadow.camera
        if (Math.abs(half - shadow.right) < 1) return
        Object.assign(shadow, { bottom: -half, far: 2600, left: -half, near: 1, right: half, top: half })
        shadow.updateProjectionMatrix()
    }

    /** Each plant's edge in its row's flash colour, its slab filling up, its belts and road running. */
    drawYards(time, dt) {
        const beat = this.reduced ? 0.6 : 0.5 + 0.5 * Math.cos(time / 620)
        for (const [code, yard] of this.yards) {
            if (!yard.group?.visible) continue
            yard.rim.opacity = yard.flash ? 0.45 + beat * 0.55 : 0
            if (yard.flash) yard.rim.color.set(yard.flash === 'red' ? '#e0383e' : '#f2b824')
            yard.grow += ((yard.done || 0) - yard.grow) * Math.min(1, dt * 2)
            yard.fill.scale.x = Math.max(0.001, yard.grow * yard.fillWidth)
            const there = this.fleet.shown.filter((truck) => truck.plant === code && !truck.legs)
            if (!this.reduced && there.some((truck) => truck.stage === 'loading'))
                this.effects.belts(code, yard, time / 1000)
            for (const line of yard.dashes) {
                const used = there.some((truck) => ROLLING[truck.stage] && truck.slot.dir === -line.userData.dir)
                rollRoad(line, used && !this.reduced ? 7 : 0, dt)
            }
        }
    }

    /** Draws more simply once frames have been coming slowly for a few seconds. */
    pace(gap) {
        // A long gap is the tab coming back or a plant being built, not a slow computer
        if (gap < 0.5) this.slow = Math.max(0, this.slow + (gap > SLOW ? gap : -gap))
        if (this.slow > 3 && this.level < EASE.length - 1) {
            this.level++
            this.slow = 0
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, EASE[this.level].ratio))
        }
        this.renderer.shadowMap.autoUpdate = this.snap || this.count++ % EASE[this.level].shadows === 0
    }

    frame(time) {
        const gap = (time - this.last) / 1000
        const dt = Math.min(0.05, gap)
        this.last = time
        if (!this.seen || !this.grid || !this.yards.size) return
        this.pace(gap)
        this.fly(time, dt)
        this.fitDepth()
        this.effects.begin()
        this.drawYards(time, dt)
        this.fleet.draw(this.yards, this.colors, this.effects, time / 1000, dt)
        this.effects.end()
        this.renderer.render(this.scene, this.camera)
        this.drawLabels(dt)
    }

    drawLabels(dt) {
        const tags = []
        for (const [key, el] of this.labels) {
            const [kind, id] = key.split('|')
            if (kind === 'plant') {
                const yard = this.yards.get(id)
                if (!yard) continue
                const { plan, s, x, z } = yard
                tags.push({ el, x: x - (plan.w / 2) * s, y: -3, z: z + (plan.d / 2) * s + 4 })
                continue
            }
            const truck = this.fleet.trucks.get(id)
            if (truck?.size && truck.show > 0.4 && this.yards.get(truck.plant)?.group?.visible)
                tags.push({ el, loose: true, x: truck.wx, y: 5.4 * truck.size, z: truck.wz })
            else el.style.opacity = 0
        }
        placeLabels(tags, this.camera, this.canvas.clientWidth, this.canvas.clientHeight, dt)
    }

    stop() {
        this.stopped = true
        this.renderer.setAnimationLoop(null)
        this.controls.dispose()
        this.field.material.map.dispose()
        this.scene.traverse((item) => item.geometry?.dispose())
        for (const map of this.fine.values()) map.dispose()
        for (const yard of this.yards.values()) yard.coarse?.dispose()
        this.renderer.dispose()
    }
}
