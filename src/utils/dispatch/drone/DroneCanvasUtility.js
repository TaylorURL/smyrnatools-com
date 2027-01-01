import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

import { Fleet } from './DroneFleetUtility'
import { loadDronePictures } from './DroneGroundUtility'
import { placeLabels } from './DroneLabelUtility'
import { HAZE } from './DroneLandUtility'
import { StageEffects } from './DroneStageUtility'
import { droneMaterials, truckPaint } from './DroneTruckPaintUtility'

/** What a slower computer draws with, a step at a time: how sharp, and how many frames share one set of shadows. */
const EASE = [
    { ratio: 2, shadows: 1 },
    { ratio: 1, shadows: 2 },
    { ratio: 0.8, shadows: 6 }
]
const SLOW = 1 / 26
const LIGHT = { day: ['#ffeed6', 2.9, 0.42], night: ['#b9cdf2', 1.25, 0.24] }

/** What the yard's scene and the road's scene share: the light, the land, the trucks, their labels and the frame loop.
 *  Each scene says when it is ready (`standing`), where its camera goes (`fly`) and what moves in it (`animate`). */
export class DroneCanvas {
    colors = {}
    labels = new Map()
    motion = 'sweep'
    level = 0
    slow = 0
    count = 0
    seen = true
    constructor(canvas, { onPick, reduced, shadows, small }) {
        Object.assign(this, { canvas, onPick, reduced, small })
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
        this.sun.shadow.mapSize.setScalar(shadows)
        Object.assign(this.sun.shadow, { bias: -0.0005, normalBias: 0.12, radius: 2.5 })
        this.scene.background = new THREE.Color()
        this.scene.fog = new THREE.Fog('#fff', 1, 1e5)
        // Pasture as far as anyone can see, under and past everything else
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
        this.field.position.y = -2
        this.field.receiveShadow = true
        this.scene.add(this.sun, this.sun.target, this.field)
        this.camera = new THREE.PerspectiveCamera(24, 1, 5, 6000)
        this.camera.position.set(0, 400, 400)
        this.ray = new THREE.Raycaster()
        this.listen()
        this.ready = Promise.all([truckPaint(), loadDronePictures()]).then(([[skin, sheet]]) => this.start(skin, sheet))
    }

    listen() {
        let down = null
        this.canvas.addEventListener('pointerdown', (event) => (down = event))
        this.canvas.addEventListener('pointerup', (event) => {
            const moved = down && Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY)
            if (moved !== null && moved < 6) this.onPick(this.under(event))
        })
        this.canvas.addEventListener('pointermove', (event) => {
            if (event.pointerType === 'mouse' && !event.buttons)
                this.canvas.style.cursor = this.under(event) ? 'pointer' : this.idleCursor || 'default'
        })
    }

    start(skin, sheet) {
        if (this.stopped) return
        this.materials = droneMaterials(skin, sheet)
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

    resize(width, height) {
        if (!width || !height) return
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.small ? 1.75 : 2, EASE[this.level].ratio))
        this.renderer.setSize(width, height, false)
        this.camera.aspect = width / height
        this.camera.updateProjectionMatrix()
        this.sized = true
        this.fit()
    }

    /** Points `ray` from the camera through the pointer. */
    aim(event) {
        const box = this.canvas.getBoundingClientRect()
        const x = ((event.clientX - box.left) / box.width) * 2 - 1
        const y = 1 - ((event.clientY - box.top) / box.height) * 2
        this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera)
    }

    /** What is under the pointer, as `{ truck }`, or null. */
    under(event) {
        if (!this.standing) return null
        this.aim(event)
        const truck = this.fleet.under(this.ray)
        return truck ? { truck } : null
    }

    /** Fits the shadows to ground reaching `half` metres from the middle. */
    shade(half) {
        const shadow = this.sun.shadow.camera
        if (Math.abs(half - shadow.right) < 1) return
        Object.assign(shadow, { bottom: -half, far: 2600, left: -half, near: 1, right: half, top: half })
        shadow.updateProjectionMatrix()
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
        if (!this.seen || !this.standing) return
        this.pace(gap)
        this.fly(time, dt)
        this.effects.begin()
        this.animate(time, dt)
        this.fleet.draw(this.places, this.colors, this.effects, time / 1000, dt)
        this.effects.end()
        this.renderer.render(this.scene, this.camera)
        placeLabels(this.tags(), this.camera, this.canvas.clientWidth, this.canvas.clientHeight, dt)
    }

    /** Where each truck's number goes, over the trucks that show. */
    tags() {
        const tags = []
        for (const [key, el] of this.labels) {
            const [kind, id] = key.split('|')
            if (kind !== 'truck') continue
            const truck = this.fleet.trucks.get(id)
            if (truck?.size && truck.show > 0.4 && this.places.get(truck.plant)?.group?.visible)
                tags.push({ el, loose: true, x: truck.wx, y: 5.4 * truck.size, z: truck.wz })
            else el.style.opacity = 0
        }
        return tags
    }

    stop() {
        this.stopped = true
        this.renderer.setAnimationLoop(null)
        this.field.material.map.dispose()
        this.scene.traverse((item) => item.geometry?.dispose())
        this.renderer.dispose()
    }
}
