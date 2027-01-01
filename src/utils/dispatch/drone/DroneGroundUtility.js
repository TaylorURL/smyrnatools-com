import YARDS from '../../../constants/dispatch/DroneYards.json'
import { footprint } from './DroneBatchPlantUtility'
import { dice } from './DroneShapeUtility'

const FONT = '"IBM Plex Sans Condensed", "IBM Plex Sans", Arial, sans-serif'
const rad = Math.PI / 180
const wear = {},
    photo = {}
/** A plant's traced yard, or a plain one for a plant not traced yet. */
export const yardOf = (code) => YARDS[code] || YARDS.default
const read = (into, code, kind) =>
    new Promise((done) => {
        const i = new Image()
        i.onload = () => {
            into[code] = i
            done()
        }
        i.onerror = done
        i.src = `/drone/${code}.${kind}`
    })
/** Reads the survey photos, the pictures of where trucks drive, and the font the ground is lettered in, before anything is painted. */
export const loadDronePictures = () =>
    Promise.all([
        document.fonts.load('700 40px "IBM Plex Sans Condensed"').catch(() => {}),
        ...Object.keys(YARDS)
            .filter((code) => code !== 'default')
            .flatMap((code) => [read(wear, code, 'png'), read(photo, code, 'jpg')])
    ])
const sheet = (w, h) => {
    const c = document.createElement('canvas')
    c.width = Math.round(w)
    c.height = Math.round(h)
    return c
}

let grains
function grain() {
    if (grains) return grains
    grains = sheet(512, 512)
    const c = grains.getContext('2d'),
        d = c.createImageData(512, 512),
        r = dice(5)
    for (let i = 0; i < d.data.length; i += 4) {
        const v = r() < 0.5 ? 0 : 255
        d.data.set([v, v, v, r() * 34], i)
    }
    c.putImageData(d, 0, 0)
    for (let i = 0; i < 420; i++) {
        const x = r() * 512,
            y = r() * 512,
            q = 3 + r() * r() * 46
        const g = c.createRadialGradient(x, y, 0, x, y, q),
            v = r() < 0.5 ? '0,0,0' : '255,255,255'
        g.addColorStop(0, `rgba(${v},.05)`)
        g.addColorStop(1, `rgba(${v},0)`)
        c.fillStyle = g
        c.fillRect(x - q, y - q, 2 * q, 2 * q)
    }
    return grains
}
const poly = (c, pts) => {
    c.beginPath()
    pts.forEach(([x, y]) => c.lineTo(x, y))
    c.closePath()
}
const line = (c, pts) => {
    c.beginPath()
    pts.forEach(([x, y]) => c.lineTo(x, y))
}
/** Runs `draw` turned about a point, in metres with y up. */
function turned(c, x, y, deg, draw) {
    c.save()
    c.translate(x, y)
    c.rotate(deg * rad)
    draw()
    c.restore()
}

/** Paints a yard's ground from above: what it is made of, where trucks wear it, and words and lines as road paint. */
export function paintGround(code, longest, words = true) {
    const Y = yardOf(code),
        [x0, x1, y0, y1] = Y.view,
        W = x1 - x0,
        H = y1 - y0,
        s = longest / Math.max(W, H)
    const cv = sheet(W * s, H * s),
        c = cv.getContext('2d')
    const metres = (k) => k.setTransform(s, 0, 0, -s, -x0 * s, y1 * s)
    const GRASS = Y.forest ? '#3f5232' : Y.green ? '#6c7f4b' : '#76844f'
    metres(c)
    c.lineJoin = c.lineCap = 'round'
    c.fillStyle = GRASS
    c.fillRect(x0, y0, W, H)
    const soft = (color, pts, blur) => {
        c.save()
        c.shadowColor = color
        c.shadowBlur = blur * s
        c.fillStyle = color
        poly(c, pts)
        c.fill()
        c.restore()
    }
    const road = (pts) => {
        c.lineCap = 'butt'
        line(c, pts)
        c.strokeStyle = '#a7a59c'
        c.lineWidth = 9.6
        c.stroke()
        c.strokeStyle = '#8a8b8b'
        c.lineWidth = 8.4
        c.stroke()
        c.lineCap = 'round'
    }
    soft(Y.lotColor || '#cbc5b7', Y.lot, 1.4)
    for (const p of Y.road || []) road(p)
    for (const p of Y.pave || []) soft('#bdbcb7', p, 0.5)
    for (const p of Y.grass || []) soft(Y.forest ? '#56693f' : '#72824c', p, 0.8)
    for (const p of Y.wild || []) soft('#4b5c38', p, 1.5)
    for (const p of Y.water || []) {
        soft('#9c8f72', p, 2)
        c.fillStyle = '#4d7a78'
        poly(c, p)
        c.fill()
    }
    // The real ground, from the public survey photo with its trucks taken out
    if (photo[code]) {
        c.save()
        c.setTransform(1, 0, 0, 1, 0, 0)
        c.imageSmoothingQuality = 'high'
        c.drawImage(photo[code], 0, 0, cv.width, cv.height)
        // The survey was flown in hard noon sun, so it is toned down until painted letters read on it
        c.globalCompositeOperation = 'multiply'
        c.fillStyle = '#dad7cf'
        c.fillRect(0, 0, cv.width, cv.height)
        c.restore()
    }
    // Saw cuts in the concrete where trucks load and turn
    if (Y.load[0] && s > 3)
        turned(c, Y.load[0][0], Y.load[0][1], Y.load[0][2], () => {
            c.strokeStyle = 'rgba(70,72,72,.26)'
            c.lineWidth = 0.1
            for (let i = -6; i <= 6; i++)
                line(c, [
                    [-18, i * 4.6],
                    [32, i * 4.6]
                ]) || c.stroke()
            for (let i = -4; i <= 7; i++)
                line(c, [
                    [i * 4.6, -28],
                    [i * 4.6, 28]
                ]) || c.stroke()
        })
    // Where tyres go the ground packs down darker
    const mask = sheet(W, H),
        m = mask.getContext('2d')
    if (wear[code]) {
        m.drawImage(wear[code], 0, 0)
        const d = m.getImageData(0, 0, W, H)
        for (let i = 0; i < d.data.length; i += 4) d.data.set([78, 72, 64, d.data[i] * (photo[code] ? 0.34 : 0.6)], i)
        m.putImageData(d, 0, 0)
        c.save()
        c.setTransform(1, 0, 0, 1, 0, 0)
        c.imageSmoothingQuality = 'high'
        c.drawImage(mask, 0, 0, cv.width, cv.height)
        c.restore()
    }
    // Spilled sand and rock round the piles, damp round the wash-outs, shade at the foot of each building
    for (const [x, y, rx, ry, , color, a = 0, kind] of Y.pile || [])
        turned(c, x, y, a, () => {
            if (kind === 1) c.translate(0, -ry * 0.3)
            c.scale(rx, ry)
            const g = c.createRadialGradient(0, 0, 0.7, 0, 0, 1.25)
            g.addColorStop(0, color)
            g.addColorStop(1, `${color}00`)
            c.fillStyle = g
            c.beginPath()
            c.arc(0, 0, 1.25, 0, 7)
            c.fill()
        })
    for (const [x, y, a] of [...(Y.slump || []), ...(Y.wash || []), ...(Y.load || [])])
        turned(c, x, y, a, () => {
            const g = c.createRadialGradient(-2, 0, 1, -2, 0, 11)
            g.addColorStop(0, 'rgba(60,66,70,.34)')
            g.addColorStop(1, 'rgba(60,66,70,0)')
            c.fillStyle = g
            c.beginPath()
            c.arc(-2, 0, 11, 0, 7)
            c.fill()
        })
    for (const [x, y, w, d, a] of Y.bld || [])
        turned(c, x, y, a, () => {
            c.save()
            c.shadowColor = 'rgba(40,38,34,.5)'
            c.shadowBlur = 2.2 * s
            c.fillStyle = '#8b887f'
            c.fillRect(-w / 2, -d / 2, w, d)
            c.restore()
        })
    c.save()
    c.setTransform(Math.max(1, s / 9), 0, 0, Math.max(1, s / 9), 0, 0)
    c.fillStyle = c.createPattern(grain(), 'repeat')
    c.fillRect(0, 0, cv.width, cv.height)
    c.restore()

    // Paint, on its own sheet so it can be worn away in places
    const top = sheet(cv.width, cv.height),
        p = top.getContext('2d')
    metres(p)
    p.strokeStyle = p.fillStyle = '#ffffff'
    p.lineCap = 'butt'
    const stall = (x, y, a, w = 2.15) =>
        turned(p, x, y, a, () => {
            p.lineWidth = 0.28
            for (const k of [-w, w]) {
                p.beginPath()
                p.moveTo(-9.6, k)
                p.lineTo(4.2, k)
                p.stroke()
            }
        })
    for (const q of Y.park || []) stall(...q)
    for (const [x, y, w, d, a] of Y.lanes || [])
        turned(p, x, y, a, () => {
            p.lineWidth = 0.14
            for (let i = 0; i <= w / 2.7; i++)
                for (const e of [-1, 1]) {
                    const u = -w / 2 + i * 2.7
                    p.beginPath()
                    p.moveTo(u, e * d * 0.5)
                    p.lineTo(u, e * (d * 0.5 - 4.6))
                    p.stroke()
                }
        })
    for (const [x, y, a] of Y.slump || [])
        turned(p, x, y, a, () => {
            p.lineWidth = 0.34
            p.strokeRect(-9.8, -2.7, 15, 5.4)
        })
    for (const [x, y, a] of Y.wash || [])
        turned(p, x, y, a, () => {
            p.lineWidth = 0.34
            p.setLineDash([1.2, 0.8])
            p.strokeRect(-9.8, -2.7, 15, 5.4)
            p.setLineDash([])
        })
    for (const [x, y, a] of Y.load || [])
        turned(p, x, y, a, () => {
            p.lineWidth = 0.34
            for (const k of [-2.7, 2.7]) {
                p.beginPath()
                p.moveTo(-3, k)
                p.lineTo(15, k)
                p.stroke()
            }
            for (let i = 0; i < 3; i++) {
                p.beginPath()
                p.moveTo(15 - i * 2.2, -1.2)
                p.lineTo(13.6 - i * 2.2, 0)
                p.lineTo(15 - i * 2.2, 1.2)
                p.stroke()
            }
        })
    // Arrows at the gate: in on one side, out on the other
    const g = Y.gate,
        n = Y.via.in[0],
        ga = Math.atan2(n[1] - g[1], n[0] - g[0]) / rad
    const arrow = (x, y, a) =>
        turned(p, x, y, a, () => {
            p.beginPath()
            ;[
                [-3, -0.28],
                [1, -0.28],
                [1, -1.05],
                [3.2, 0],
                [1, 1.05],
                [1, 0.28],
                [-3, 0.28]
            ].forEach(([u, v]) => p.lineTo(u, v))
            p.closePath()
            p.fill()
        })
    const gx = g[0] + (n[0] - g[0]) * 0.35,
        gy = g[1] + (n[1] - g[1]) * 0.35,
        nx = -Math.sin(ga * rad) * 2,
        ny = Math.cos(ga * rad) * 2
    arrow(gx - nx, gy - ny, ga)
    arrow(gx + nx, gy + ny, ga + 180)
    if (words)
        for (const [text, x, y, a, h] of Y.label)
            turned(p, x, y, a, () => {
                p.scale(1, -1)
                p.font = `700 ${h * 1.38}px ${FONT}`
                p.textAlign = 'center'
                p.textBaseline = 'middle'
                p.letterSpacing = `${h * 0.05}px`
                p.fillText(text, 0, h * 0.08)
            })
    p.setTransform(Math.max(1, s / 6), 0, 0, Math.max(1, s / 6), 0, 0)
    p.globalCompositeOperation = 'destination-out'
    p.fillStyle = p.createPattern(grain(), 'repeat')
    for (let i = 0; i < 2; i++) p.fillRect(0, 0, cv.width, cv.height)
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalAlpha = 0.95
    c.shadowColor = 'rgba(38,36,32,.75)'
    c.shadowBlur = 0.55 * s
    c.drawImage(top, 0, 0)
    return cv
}

/** The road under a yard: trucks out, trucks back, and trucks on the job. */
export const ROAD = { d: 34, job: 27, plant: 6.5, split: 0.62, transit: 16.8 }
export function paintRoad(W) {
    const s = 11,
        cv = sheet(W * s, ROAD.d * s),
        c = cv.getContext('2d'),
        X = W * ROAD.split
    c.scale(s, s)
    c.fillStyle = '#74777a'
    c.fillRect(0, 0, W, ROAD.d)
    c.fillStyle = '#b9ad94'
    c.fillRect(X, 0, W - X, ROAD.d)
    c.save()
    c.setTransform(1.4, 0, 0, 1.4, 0, 0)
    c.fillStyle = c.createPattern(grain(), 'repeat')
    c.fillRect(0, 0, cv.width, cv.height)
    c.restore()
    c.fillStyle = c.strokeStyle = 'rgba(255,255,255,.92)'
    c.fillRect(2, 1.2, X - 3, 0.3)
    c.fillRect(2, ROAD.d - 1.5, X - 3, 0.3)
    c.fillStyle = 'rgba(255,255,255,.92)'
    c.textBaseline = 'middle'
    const text = (t, x, y, h) => {
        c.font = `700 ${h * 1.38}px ${FONT}`
        c.fillText(t, x, y)
    }
    return { X, cv, text }
}

/** What each two-metre square costs to drive over, so trucks keep to where trucks really go. */
export function driveMap(code) {
    const Y = yardOf(code),
        [x0, x1, y0, y1] = Y.view,
        w = Math.ceil((x1 - x0) / 2),
        h = Math.ceil((y1 - y0) / 2)
    const cv = sheet(w, h),
        c = cv.getContext('2d', { willReadFrequently: true })
    c.fillStyle = '#404040'
    c.fillRect(0, 0, w, h)
    c.setTransform(0.5, 0, 0, -0.5, -x0 / 2, y1 / 2)
    c.lineJoin = 'round'
    const fill = (v, pts) => {
        c.fillStyle = v
        poly(c, pts)
        c.fill()
    }
    fill('#fff', Y.lot)
    for (const p of Y.grass || []) fill('#404040', p)
    for (const p of Y.wild || []) fill('#404040', p)
    for (const p of Y.pave || []) fill('#fff', p)
    c.strokeStyle = '#fff'
    c.lineWidth = 9
    for (const p of Y.road || []) {
        line(c, p)
        c.stroke()
    }
    c.fillStyle = c.strokeStyle = '#000'
    for (const p of Y.water || []) fill('#000', p)
    for (const [x, y, rx, ry, , , a = 0] of Y.pile || [])
        turned(c, x, y, a, () => {
            c.beginPath()
            c.ellipse(0, 0, rx + 1, ry + 1, 0, 0, 7)
            c.fill()
        })
    for (const [x, y, bw, d, a] of Y.bld || [])
        turned(c, x, y, a, () => c.fillRect(-bw / 2 - 2, -d / 2 - 2, bw + 4, d + 4))
    for (const part of Y.rig) {
        const size = footprint(part)
        if (size)
            turned(c, size[0], size[1], size[4], () =>
                c.fillRect(-size[2] / 2 - 1.4, -size[3] / 2 - 1.4, size[2] + 2.8, size[3] + 2.8)
            )
    }
    c.lineWidth = 4
    for (const p of Y.wall || []) {
        line(c, p)
        c.stroke()
    }
    const px = c.getImageData(0, 0, w, h).data
    const wc = sheet(w, h),
        k = wc.getContext('2d', { willReadFrequently: true })
    if (wear[code]) k.drawImage(wear[code], 0, 0, w, h)
    const tr = k.getImageData(0, 0, w, h).data,
        cost = new Float32Array(w * h)
    for (let i = 0; i < w * h; i++) {
        const v = px[i * 4]
        cost[i] = v < 24 ? 70 : v < 110 ? 9 : 1 + 2.6 * (1 - Math.min(1, tr[i * 4] / 90))
    }
    return { cost, h, w, x0, y1 }
}
