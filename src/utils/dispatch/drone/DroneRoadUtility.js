import { frameGround } from './DroneCameraUtility'
import { DroneCanvas } from './DroneCanvasUtility'
import { ROLLING } from './DroneFleetUtility'
import { buildRoad, grass, ROAD, rollRoad } from './DroneRoadModelUtility'
import { leg } from './DroneRouteUtility'
import { groundSurface } from './DroneSurfaceUtility'

/** The widths the road comes in, in metres: no narrower than a phone needs, and only as wide as its trucks take. */
const LEAST_W = 80
const MOST_W = 560
/** How much ground in front of and behind the road is in view. */
const VIEW_D = ROAD.d + 14
const LANE_GAP = 15
/** Trucks on site stand far enough apart to read their numbers, or close together when every plant's are here. */
const SITE_GAP = { all: 6.4, one: 9 }
const SPEED = 10
const LEAN = 1
/** Room over the trucks for their numbers, in metres. */
const TALL = 8
/** Every truck on the road is on the one road, whichever plant it is from. */
const HERE = 'road'
/** The nearest two fingers can bring the road, against all of it in view. */
const NEAREST = 0.22
const untouched = () => ({ x: 0, z: 0, zoom: 1 })

/** Every place on a road `w` metres wide, with `gap` metres between the trucks on site. Each lane fills from its front, then a second line beside it. */
export function roadPlan(w, gap) {
    const X = w * ROAD.split
    const far = -ROAD.d / 2
    const room = Math.max(2, Math.floor((X - 12) / LANE_GAP))
    const lane = (z, dir) =>
        Array.from({ length: room }, (_, i) => ({
            a: dir > 0 ? 0 : Math.PI,
            dir,
            kind: 'lane',
            x: -w / 2 + (dir > 0 ? X - 10 - i * LANE_GAP : 10 + i * LANE_GAP),
            z: far + z
        }))
    const twice = (places) => [
        ...places,
        ...places.slice(0, -1).map((place) => ({ ...place, x: place.x - 7.5 * place.dir, z: place.z + 4.6 }))
    ]
    const pad = w - X - 17
    const site = Array.from({ length: Math.floor(pad / gap) * 2 }, (_, i) => ({
        a: i % 2 ? -Math.PI / 2 : Math.PI / 2,
        kind: 'site',
        x: -w / 2 + X + 19 + (i >> 1) * gap,
        z: far + (i % 2 ? 27.2 : 7)
    }))
    return {
        X,
        pad,
        slots: {
            site,
            toJob: twice(lane(ROAD.job, 1)),
            toPlant: twice(lane(ROAD.plant, -1)),
            transit: lane(ROAD.transit, 1)
        },
        w
    }
}

/** The road's own scene: trucks on their way to jobs, on site, on their way back and between plants. */
export class RoadScene extends DroneCanvas {
    places = new Map()
    trucks = []
    counts = {}
    done = 0
    grow = 0
    own = untouched()
    constructor(canvas, options) {
        super(canvas, { ...options, shadows: options.small ? 1024 : 2048 })
        this.field.position.y = -0.3
        this.field.scale.setScalar(0.2)
        groundSurface(Object.assign(this.field.material, { map: grass(3200) }))
        this.sun.position.set(-90, 200, 120)
    }

    get standing() {
        return this.places.size > 0
    }

    get gap() {
        return this.code ? SITE_GAP.one : SITE_GAP.all
    }

    /** The narrowest road that fills the frame and has a place for every truck. */
    width() {
        const fills = (w) => {
            const view = frameGround(this.camera, w, VIEW_D, 0, LEAN, TALL)
            return view.across >= view.dist - 0.01
        }
        const holds = (w) => {
            const { slots } = roadPlan(w, this.gap)
            return Object.entries(this.counts).every(([stage, count]) => slots[stage].length >= count)
        }
        let w = LEAST_W
        while (w < MOST_W && !(fills(w) && holds(w))) w += 8
        return w
    }

    /** Builds the road again when the frame or the trucks need another width. */
    fit() {
        const w = this.width()
        const before = this.places.get(HERE)
        if (before?.plan.w === w && before.gap === this.gap) return
        if (before) {
            this.scene.remove(before.group)
            const shared = new Set(Object.values(this.materials))
            before.group.traverse((item) => {
                if (!item.userData.shared) item.geometry?.dispose()
                if (item.material && !shared.has(item.material)) {
                    item.material.map?.dispose()
                    item.material.dispose()
                }
            })
        }
        const plan = roadPlan(w, this.gap)
        const road = buildRoad(plan, this.materials)
        this.scene.add(road.group)
        this.places.set(HERE, { ...road, gap: this.gap, plan, s: 1, x: 0, z: 0 })
        this.shade(w * 0.56)
        this.snap = true
        this.place()
    }

    /** Takes the trucks of one plant, or of them all, as `{ id, on, stage }`. `code` says which, and `done` is the share
     *  of its yards already sent. */
    setTrucks({ code, done, trucks }) {
        const counts = {}
        for (const { stage } of trucks) counts[stage] = (counts[stage] || 0) + 1
        if (code !== this.code) Object.assign(this, { grow: done, own: untouched(), snap: true })
        Object.assign(this, { code, counts, done, trucks })
        if (!this.sized) return
        const { plan } = this.places.get(HERE) || {}
        // It only widens while one plant is up, so the road does not jump about as trucks come and go
        if (this.snap || Object.entries(counts).some(([stage, count]) => plan.slots[stage].length < count)) this.fit()
        this.place()
    }

    /** Gives every truck its place, driving there when it was somewhere else on the road. */
    place() {
        const { fleet } = this
        const { plan } = this.places.get(HERE)
        const still = this.snap || this.reduced
        const ids = new Set(this.trucks.map(({ id }) => id))
        for (const truck of fleet.trucks.values()) {
            if (ids.has(truck.id) || truck.gone) continue
            truck.gone = true
            if (still) fleet.settle(truck)
            else if (truck.stage === 'toPlant')
                Object.assign(truck, {
                    legs: [this.pass(truck, { a: Math.PI, x: -plan.w / 2 - 20, z: truck.z })],
                    run: 0
                })
        }
        const taken = new Set()
        const fresh = []
        for (const { id, on, stage } of this.trucks) {
            const truck = fleet.truck(id)
            const stays = truck.stage === stage && plan.slots[stage].includes(truck.slot)
            if (stays) taken.add(truck.slot)
            else fresh.push({ from: truck.slot && { ...truck }, stage, truck })
            Object.assign(truck, { gone: false, on, plant: HERE, stage })
        }
        for (const { from, stage, truck } of fresh) {
            const slot = plan.slots[stage].find((one) => !taken.has(one)) || plan.slots[stage].at(-1)
            taken.add(slot)
            truck.slot = slot
            if (still) fleet.settle(truck)
            else if (from) Object.assign(truck, { legs: this.drive(from, slot), run: 0, v: 0 })
            else if (slot.dir > 0) {
                // Out of the plant, which is off the left end
                const start = { a: 0, x: -plan.w / 2 - 20, z: slot.z }
                Object.assign(truck, { ...start, fade: 1, legs: [this.pass(start, slot)], run: 0, v: SPEED })
            } else {
                fleet.settle(truck)
                truck.fade = 0
            }
        }
    }

    /** A drive along the road, pulling into the middle lane to get round the trucks between. */
    pass(from, to) {
        const way = Math.sign(to.x - from.x) || 1
        const middle = ROAD.transit - ROAD.d / 2
        const far = Math.abs(to.x - from.x)
        const points =
            far > 50 ? [from, { x: from.x + way * 16, z: middle }, { x: to.x - way * 16, z: middle }, to] : [from, to]
        return leg(points, { speed: SPEED })
    }

    /** The legs from one place on the road to another, backing away from a pour and coming up behind the next one. */
    drive(from, to) {
        const { X, w } = this.places.get(HERE).plan
        const edge = -w / 2 + X
        const legs = []
        let at = from
        if (from.slot?.kind === 'site' && to.kind !== 'site') {
            const out = { x: from.x, z: from.z - Math.sin(from.slot.a) * 10 }
            legs.push(leg([from, out], { back: true, speed: 4 }))
            at = out
            legs.push(leg([out, { x: edge + 6, z: out.z }, { x: edge - 10, z: to.z }, to], { speed: SPEED }))
            return legs
        }
        if (to.kind !== 'site') return [this.pass(at, to)]
        const behind = to.z - Math.sin(to.a) * 11
        return [
            leg(
                [
                    at,
                    { x: edge - 2, z: at.z },
                    { x: edge + 8, z: behind },
                    { x: to.x - 4, z: behind },
                    { x: to.x, z: to.z - Math.sin(to.a) * 6 },
                    to
                ],
                {
                    speed: SPEED
                }
            )
        ]
    }

    /** Metres across a pixel of the canvas, `zoom` being how near the camera is. */
    metres(zoom) {
        const { dist } = frameGround(this.camera, this.places.get(HERE).plan.w, VIEW_D, 0, LEAN, TALL)
        return (2 * Math.tan((this.camera.fov * Math.PI) / 360) * dist * zoom) / this.canvas.clientHeight
    }

    /** Looks at another part of the road, never past what is in view from all the way out. */
    slide(x, z, zoom) {
        const room = (1 - zoom) / 2
        const within = (value, size) => Math.max(-size * room, Math.min(size * room, value))
        this.own = { x: within(x, this.places.get(HERE).plan.w), z: within(z, VIEW_D), zoom }
    }

    /** One finger slides along the road once it is near. */
    drag(dx, dy) {
        if (!this.standing) return
        const { x, z, zoom } = this.own
        const size = this.metres(zoom)
        this.slide(x - dx * size, z - (dy * size) / Math.cos(LEAN), zoom)
    }

    /** Two fingers bring the road nearer, and what is under them stays there. */
    pinch({ at, from, scale }) {
        if (!this.standing) return
        const { clientHeight, clientWidth } = this.canvas
        const { x, z, zoom } = this.own
        const near = Math.max(NEAREST, Math.min(1, zoom / scale))
        const [before, after] = [this.metres(zoom), this.metres(near)]
        const across = (from.x - clientWidth / 2) * before - (at.x - clientWidth / 2) * after
        const down = (from.y - clientHeight / 2) * before - (at.y - clientHeight / 2) * after
        this.slide(x + across, z + down / Math.cos(LEAN), near)
    }

    /** Looks down the road from in front, leaning a little from side to side. */
    fly(time) {
        const { plan } = this.places.get(HERE)
        const swing = this.reduced || this.motion === 'still' ? 0 : 0.045 * Math.sin(time / 9000)
        const view = frameGround(this.camera, plan.w, VIEW_D, swing, LEAN, TALL)
        const { x, z, zoom } = this.own
        view.target.x += x
        view.target.z += z
        this.camera.position.setFromSphericalCoords(view.dist * zoom, view.pol, view.az).add(view.target)
        this.camera.lookAt(view.target)
        Object.assign(this.camera, { far: view.dist * 4 + 800, near: view.dist * zoom * 0.3 })
        this.camera.updateProjectionMatrix()
        Object.assign(this.scene.fog, { far: view.dist * (1.6 + zoom), near: view.dist * (0.15 + zoom) })
        this.snap = false
    }

    animate(time, dt) {
        const road = this.places.get(HERE)
        this.grow += (this.done - this.grow) * Math.min(1, dt * 2)
        road.fill.scale.x = Math.max(0.001, this.grow * road.fillWidth)
        for (const line of road.dashes) {
            const used = this.trucks.some(
                ({ stage }) => ROLLING[stage] && (stage === 'toPlant' ? 1 : -1) === line.userData.dir
            )
            rollRoad(line, used && !this.reduced ? 7 : 0, dt)
        }
    }
}
