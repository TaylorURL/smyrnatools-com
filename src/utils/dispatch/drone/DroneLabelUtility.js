import * as THREE from 'three'

const spot = new THREE.Vector3()

/** Puts each label on the page where its truck or plant shows, `tags` as `{ el, x, y, z, loose }` in the scene. A loose
 *  one, a truck's, is nudged up where two would cover each other. */
export function placeLabels(tags, camera, width, height, dt) {
    const loose = []
    for (const tag of tags) {
        spot.set(tag.x, tag.y, tag.z).project(camera)
        const x = ((spot.x + 1) / 2) * width
        const y = ((1 - spot.y) / 2) * height
        if (tag.loose) loose.push({ el: tag.el, x, y })
        else tag.el.style.transform = `translate(${x}px, ${y}px)`
        tag.el.style.opacity = 1
    }
    loose.sort((a, b) => b.y - a.y)
    const placed = []
    for (const { el, x, y } of loose) {
        const box = el.firstElementChild
        const w = box.offsetWidth / 2 + 1
        const h = box.offsetHeight + 2
        let top = y
        for (let tries = 0; tries < 6; tries++) {
            const under = placed.find((p) => Math.abs(p.x - x) < p.w + w && top > p.y - p.h && top - h < p.y)
            if (!under) break
            top = under.y - under.h - 0.5
        }
        placed.push({ h, w, x, y: top })
        el.lift = el.lift === undefined ? top - y : el.lift + (top - y - el.lift) * Math.min(1, dt * 6)
        el.style.transform = `translate(${x}px, ${y + el.lift}px)`
    }
}
