/** How far a finger goes before it means to drag, in pixels. */
const SLIP = 8

/** Reads fingers on a scene's canvas. One finger going sideways turns or slides the scene, and up or down it scrolls the
 *  page as anywhere else. Two fingers always have the scene: apart or together, twisted, or moved.
 *
 *  `on` has `start()` and `end()` round each use, `drag(dx, dy)` for one finger, and `pinch({ at, from, scale, twist })`
 *  for two: their middle now and before, how much further apart they are, and how far round they have gone. */
export class DroneTouch {
    /** What the fingers down are doing: `wait` until they say, `page`, `drag` or `pinch`. */
    mode = null
    constructor(canvas, on) {
        this.canvas = canvas
        this.on = on
        canvas.style.touchAction = 'pan-y'
        // Not passive, so the page can be kept still under two fingers
        for (const [name, run] of [
            ['touchstart', this.change],
            ['touchend', this.change],
            ['touchcancel', this.change],
            ['touchmove', this.move]
        ])
            canvas.addEventListener(name, run.bind(this), { passive: false })
    }

    /** The first two fingers on the canvas, in its own pixels. */
    fingers(event) {
        const box = this.canvas.getBoundingClientRect()
        return [...event.targetTouches]
            .slice(0, 2)
            .map(({ clientX, clientY }) => ({ x: clientX - box.left, y: clientY - box.top }))
    }

    use(mode) {
        const held = (one) => one === 'drag' || one === 'pinch'
        const was = held(this.mode)
        this.mode = mode
        if (held(mode) && !was) this.on.start()
        if (!held(mode) && was) this.on.end()
    }

    /** A finger has come down or gone up. */
    change(event) {
        this.last = this.fingers(event)
        if (this.last.length === 2) {
            // A page already on its way can't be stopped, and keeps the fingers
            if (!event.cancelable && this.mode === 'page') return
            if (event.cancelable) event.preventDefault()
            this.use('pinch')
        } else if (!this.last.length) this.use(null)
        else if (this.mode === 'pinch') this.use('drag')
        else if (!this.mode) this.mode = 'wait'
    }

    move(event) {
        const now = this.fingers(event)
        const { last } = this
        if (this.mode === 'page' || !last || now.length !== last.length || !now.length) return
        if (this.mode === 'wait') {
            const [across, down] = [Math.abs(now[0].x - last[0].x), Math.abs(now[0].y - last[0].y)]
            if (Math.max(across, down) < SLIP) return
            this.use(across > down ? 'drag' : 'page')
            if (this.mode === 'page') return
        }
        if (event.cancelable) event.preventDefault()
        this.last = now
        if (this.mode === 'drag') this.on.drag(now[0].x - last[0].x, now[0].y - last[0].y)
        if (this.mode === 'pinch') this.on.pinch(pinched(last, now))
    }
}

/** How two fingers went from `last` to `now`. */
export function pinched(last, now) {
    const middle = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
    const apart = ([a, b]) => Math.max(20, Math.hypot(b.x - a.x, b.y - a.y))
    const way = ([a, b]) => Math.atan2(b.y - a.y, b.x - a.x)
    const twist = way(now) - way(last)
    return {
        at: middle(now),
        from: middle(last),
        scale: apart(now) / apart(last),
        twist: Math.atan2(Math.sin(twist), Math.cos(twist))
    }
}
