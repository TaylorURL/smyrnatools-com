import { dice } from './DroneShapeUtility'

const rad = Math.PI / 180
/** Half the distance between a mixer's wheels, in metres. */
const TREAD = 1.02

const inside = (x, y, shape) =>
    shape.reduce((is, [ax, ay], i) => {
        const [bx, by] = shape[(i || shape.length) - 1]
        return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !is : is
    }, false)
/** A point `d` metres ahead of a place given as [x, y, degrees]. */
const ahead = ([x, y, a], d) => [x + Math.cos(a * rad) * d, y + Math.sin(a * rad) * d]

/** The ways trucks go over and over: in at the gate, under the plant, to the slump stand and out, and from each stall. */
function ways(Y) {
    const { gate, load, park = [], slump = [], via, wait = [] } = Y
    const all = []
    for (const spot of load) {
        all.push([gate, ...via.in, ahead(spot, 24), ahead(spot, 10), ahead(spot, -4)])
        for (const stand of slump) all.push([ahead(spot, 2), ahead(spot, 20), ahead(stand, -18), ahead(stand, 3)])
    }
    for (const stand of slump) all.push([ahead(stand, 0), ahead(stand, 14), ...via.out, gate])
    for (const spot of [...wait, ...park.filter((_, i) => i % 2)])
        all.push([ahead(spot, -3), ahead(spot, 12), ahead(load[0] || spot, 22)])
    return all
}

/** A smooth line through points, each moved a little by `r` and the whole set `side` metres across. */
function trail(points, side, r, loose) {
    const moved = points.map(([x, y]) => [x + (r() - 0.5) * loose, y + (r() - 0.5) * loose])
    const line = []
    for (let i = 0; i < moved.length - 1; i++) {
        const [p0, p1, p2, p3] = [moved[i - 1] || moved[i], moved[i], moved[i + 1], moved[i + 2] || moved[i + 1]]
        const steps = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 1.5)
        for (let j = 0; j < steps; j++) {
            const t = j / steps
            const at = [0, 1].map(
                (k) =>
                    0.5 *
                    (2 * p1[k] +
                        (p2[k] - p0[k]) * t +
                        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
                        (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3)
            )
            line.push(at)
        }
    }
    return line.map(([x, y], i) => {
        const [ax, ay] = line[Math.max(0, i - 1)]
        const [bx, by] = line[Math.min(line.length - 1, i + 1)]
        const long = Math.hypot(bx - ax, by - ay) || 1
        return [x - ((by - ay) / long) * side, y + ((bx - ax) / long) * side]
    })
}

/** Draws the wear a yard picks up, over its ground in metres: tyre tracks, cracks and their sealing, oil under parked trucks,
 *  spilled concrete, and loose stones. */
export function paintWear(c, Y, seed) {
    const r = dice(seed + 41)
    const grass = [...(Y.grass || []), ...(Y.wild || []), ...(Y.water || [])]
    const paved = (x, y) => inside(x, y, Y.lot) && !grass.some((shape) => inside(x, y, shape))
    const draw = (points, color, wide) => {
        c.beginPath()
        points.forEach(([x, y]) => c.lineTo(x, y))
        c.strokeStyle = color
        c.lineWidth = wide
        c.stroke()
    }
    c.save()
    c.beginPath()
    Y.lot.forEach(([x, y]) => c.lineTo(x, y))
    c.closePath()
    c.clip()
    c.lineCap = 'butt'
    for (const way of ways(Y))
        for (let n = 0; n < 7; n++) {
            const seedOf = Math.floor(r() * 1e6)
            const dark = r() < 0.72
            const tone = dark ? `rgba(46,42,37,${0.035 + r() * 0.08})` : `rgba(226,221,208,${0.05 + r() * 0.08})`
            for (const side of [-TREAD, TREAD]) draw(trail(way, side, dice(seedOf + 1), 5), tone, 0.34 + r() * 0.2)
        }
    c.lineCap = 'round'

    const [x0, x1, y0, y1] = Y.view
    const spot = () => [x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)]
    for (let n = 0; n < ((x1 - x0) * (y1 - y0)) / 210; n++) {
        let [x, y] = spot()
        let a = r() * 6.3
        const line = []
        for (let i = 0; i < 8 + r() * 22 && paved(x, y); i++) {
            line.push([x, y])
            a += (r() - 0.5) * 1.1
            x += Math.cos(a) * 0.8
            y += Math.sin(a) * 0.8
        }
        if (line.length < 4) continue
        if (n % 5 === 0) draw(line, 'rgba(34,33,32,.34)', 0.2)
        else {
            draw(line, `rgba(48,45,40,${0.24 + r() * 0.2})`, 0.06 + r() * 0.05)
            const from = Math.floor(line.length / 2)
            const [bx, by] = line[from]
            draw(
                [0, 1, 2, 3].map((i) => [
                    bx + Math.cos(a + 1.4) * i * 0.8 + r() * 0.3,
                    by + Math.sin(a + 1.4) * i * 0.8 + r() * 0.3
                ]),
                'rgba(48,45,40,.24)',
                0.06
            )
        }
    }

    const blot = (x, y, q, color) => {
        const g = c.createRadialGradient(x, y, q * 0.2, x, y, q)
        g.addColorStop(0, `rgba(${color})`)
        g.addColorStop(1, `rgba(${color.replace(/[^,]+$/, '0')})`)
        c.fillStyle = g
        c.fillRect(x - q, y - q, q * 2, q * 2)
    }
    for (const place of [...(Y.park || []), ...(Y.wait || []), ...Y.load])
        for (let i = 0; i < 5; i++) {
            const [x, y] = ahead(place, -7 + r() * 9)
            blot(x + (r() - 0.5) * 1.6, y + (r() - 0.5) * 1.6, 0.25 + r() * 0.8, `30,27,24,${0.16 + r() * 0.22}`)
        }
    for (const place of [...(Y.slump || []), ...(Y.wash || []), ...Y.load])
        for (let i = 0; i < 46; i++) {
            const [x, y] = ahead(place, (r() - 0.5) * 16)
            const size = 0.08 + r() * r() * 0.7
            c.fillStyle = `rgba(206,203,194,${0.2 + r() * 0.35})`
            c.beginPath()
            c.ellipse(x + (r() - 0.5) * 9, y + (r() - 0.5) * 9, size, size * (0.4 + r() * 0.6), r() * 3, 0, 7)
            c.fill()
        }
    for (const [x, y, rx, ry, , color] of Y.pile || [])
        for (let i = 0; i < 190; i++) {
            const a = r() * 6.3
            const q = 0.92 + r() * r() * 0.5
            c.globalAlpha = 0.35 + r() * 0.5
            c.fillStyle = color
            const size = 0.08 + r() * 0.2
            c.fillRect(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, size, size)
        }
    for (let i = 0; i < 5200; i++) {
        const [x, y] = spot()
        c.globalAlpha = 0.1 + r() * 0.28
        c.fillStyle = r() < 0.5 ? '#3c3833' : '#e9e4d8'
        const size = 0.06 + r() * 0.12
        c.fillRect(x, y, size, size)
    }
    c.restore()
}

/** Where water lies on a yard, white on black and seen from above: under the plant, at the slump stand and wash-outs, and
 *  in a few low places. */
export function paintWet(Y, seed) {
    const r = dice(seed + 77)
    const [x0, x1, y0, y1] = Y.view
    const size = 320 / Math.max(x1 - x0, y1 - y0)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round((x1 - x0) * size)
    canvas.height = Math.round((y1 - y0) * size)
    const c = canvas.getContext('2d')
    c.fillRect(0, 0, canvas.width, canvas.height)
    c.setTransform(size, 0, 0, -size, -x0 * size, y1 * size)
    c.globalCompositeOperation = 'lighter'
    const pool = (x, y, q, wet) => {
        const g = c.createRadialGradient(x, y, 0, x, y, q)
        g.addColorStop(0, `rgba(255,255,255,${wet})`)
        g.addColorStop(1, 'rgba(255,255,255,0)')
        c.fillStyle = g
        c.fillRect(x - q, y - q, q * 2, q * 2)
    }
    for (const place of [...(Y.slump || []), ...(Y.wash || [])])
        for (let i = 0; i < 4; i++) {
            const [x, y] = ahead(place, -12 + i * 4.5)
            pool(x + (r() - 0.5) * 5, y + (r() - 0.5) * 5, 4 + r() * 4, 0.42)
        }
    for (const place of Y.load)
        for (let i = 0; i < 3; i++) {
            const [x, y] = ahead(place, -6 + i * 7)
            pool(x + (r() - 0.5) * 6, y + (r() - 0.5) * 6, 4 + r() * 4, 0.36)
        }
    for (let i = 0, kept = 0; i < 200 && kept < 11; i++) {
        const [x, y] = [x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)]
        if (!inside(x, y, Y.lot) || (Y.grass || []).some((shape) => inside(x, y, shape))) continue
        kept++
        pool(x, y, 3 + r() * 6, 0.62)
    }
    return canvas
}
