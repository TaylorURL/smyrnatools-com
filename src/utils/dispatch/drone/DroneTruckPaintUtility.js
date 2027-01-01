import * as THREE from 'three'

import { weathered } from './DroneSurfaceUtility'
import { leafMaterial } from './DroneTreeUtility'

const WHITE_PAINT = '#f7f7f4'
const RED = '#b3131f'
const X = Math.PI / 2

const load = (src) =>
    new Promise((ok, no) => {
        const i = new Image()
        i.onload = () => ok(i)
        i.onerror = no
        i.src = src
    })
function star(c, x, y, r, a = 0) {
    c.beginPath()
    for (let i = 0; i < 10; i++) {
        const t = a - X + (i * Math.PI) / 5,
            q = i % 2 ? r * 0.4 : r
        c.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q)
    }
    c.fill()
}
/** The drum's wrap and the sheet of logos and stripes, painted from the site's own SRM logo. */
export async function truckPaint() {
    const logo = await load('/srm-logo.svg')
    const big = document.createElement('canvas')
    big.width = 892
    big.height = 340
    const b = big.getContext('2d')
    b.drawImage(logo, 0, 0, 892, 340)
    b.globalCompositeOperation = 'source-atop'
    b.fillStyle = '#1d1f24'
    b.fillRect(0, 262, 892, 78)
    // Wrap: across is round the drum, up is toward the mouth
    const skin = document.createElement('canvas')
    skin.width = 2048
    skin.height = 1536
    const c = skin.getContext('2d'),
        Y = (x) => 1536 * (1 - (x + 2.95) / 6.37)
    c.fillStyle = WHITE_PAINT
    c.fillRect(0, 0, 2048, 1536)
    c.fillStyle = 'rgba(120,125,130,.35)'
    for (const x of [-2.3, -0.7]) c.fillRect(0, Y(x), 2048, 3)
    c.fillStyle = '#1e2f6b'
    c.fillRect(0, 0, 2048, Y(0.95))
    c.fillStyle = '#ffffff'
    for (let r = 0; r < 4; r++)
        for (let i = 0; i < 9; i++) star(c, ((i + (r % 2) / 2) * 2048) / 9 + 60, Y(1.35 + r * 0.5), 46 + r * 5, r + i)
    // The logo reads along the truck on both sides; one turn is about 7.6 round and 6.4 long
    for (const [u, a] of [
        [0.945, -X],
        [-0.055, -X],
        [0.555, X]
    ]) {
        c.save()
        c.translate(u * 2048, Y(-0.8))
        c.rotate(a)
        c.scale(1536 / 6.37, 2048 / 7.6)
        c.drawImage(big, -1.3, -0.5, 2.6, 0.99)
        c.restore()
    }
    const sheet = document.createElement('canvas')
    sheet.width = 1024
    sheet.height = 1024
    const s = sheet.getContext('2d')
    s.drawImage(big, 46, 180, 420, 160)
    // Hood: SRM in white over two stripes that bend up the front edge
    const mask = document.createElement('canvas')
    mask.width = 892
    mask.height = 340
    const m = mask.getContext('2d')
    m.drawImage(logo, 0, 0, 892, 340)
    m.globalCompositeOperation = 'source-in'
    m.fillStyle = '#fff'
    m.fillRect(0, 0, 892, 340)
    s.drawImage(mask, 150, 0, 742, 246, 512 + 165, 150, 220, 74)
    s.strokeStyle = '#fff'
    for (const [o, w] of [
        [0, 15],
        [26, 7]
    ]) {
        s.lineWidth = w
        s.beginPath()
        s.moveTo(512 + 22 + o * 0.5, 448 - o)
        s.lineTo(512 + 430 - o, 436 - o)
        s.quadraticCurveTo(512 + 470 - o, 430 - o, 512 + 464 - o, 390 - o)
        s.lineTo(512 + 388 - o * 0.6, 40)
        s.stroke()
    }
    for (let i = 0; i < 5; i++) {
        s.fillStyle = i % 2 ? '#fff' : RED
        s.fillRect(0, 768 + i * 51.2, 1024, 52)
    }
    return [skin, sheet].map((cv) => {
        const t = new THREE.CanvasTexture(cv)
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 8
        t.generateMipmaps = true
        return t
    })
}

const painted = (options) => new THREE.MeshStandardMaterial({ vertexColors: true, ...options })
/** The materials trucks, yards and the land round them are made of, given the drum's wrap, the sheet of logos, and the
 *  `clock` that stirs the leaves and the water. */
export const droneMaterials = (skin, sheet, clock) => ({
    bark: weathered(painted({ roughness: 0.95 }), 0.4, { foot: 0, scale: 0.5 }),
    block: weathered(painted({ roughness: 0.94 }), 0.3, { foot: 0.45, scale: 0.34 }),
    clock,
    dark: weathered(painted({ roughness: 0.68 }), 0.2, { foot: 0.1, scale: 0.4 }),
    decal: painted({ alphaTest: 0.35, map: sheet, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.35 }),
    glass: new THREE.MeshStandardMaterial({ color: '#1a2630', envMapIntensity: 1.6, metalness: 0.35, roughness: 0.06 }),
    grit: weathered(painted({ roughness: 0.98, side: THREE.DoubleSide }), 0.34, { foot: 0, scale: 0.42, stones: 0.55 }),
    leaf: leafMaterial(clock),
    light: painted({ roughness: 0.2 }),
    matte: weathered(painted({ roughness: 0.93, side: THREE.DoubleSide }), 0.16, { foot: 0.25 }),
    metal: painted({ metalness: 0.85, roughness: 0.28 }),
    paint: weathered(painted({ envMapIntensity: 1.25, roughness: 0.36, side: THREE.DoubleSide }), 0.07, { foot: 0.22 }),
    pool: new THREE.MeshStandardMaterial({ envMapIntensity: 1.3, roughness: 0.09, vertexColors: true }),
    roofing: weathered(painted({ metalness: 0.15, roughness: 0.5 }), 0.17, { foot: 0, ribs: 0.9 }),
    shingle: weathered(painted({ roughness: 0.96 }), 0.3, { foot: 0, ribs: 0.5, scale: 0.6 }),
    siding: weathered(painted({ metalness: 0.1, roughness: 0.58, side: THREE.DoubleSide }), 0.13, { ribs: 0.62 }),
    skin: painted({ map: skin, roughness: 0.28 }),
    steel: weathered(painted({ metalness: 0.3, roughness: 0.48 }), 0.2, { foot: 0.2, scale: 0.5 })
})
