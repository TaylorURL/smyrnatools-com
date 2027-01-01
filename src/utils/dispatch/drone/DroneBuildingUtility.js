import * as THREE from 'three'

import { box, cyl, dice, rbox } from './DroneShapeUtility'

const R = Math.PI / 180,
    X = Math.PI / 2
const TRIM = '#e9e7e0',
    DOOR = '#767b80',
    FRAME = '#4b5056',
    APRON = '#b4b1a8'
const ROOFS = ['#5b534c', '#6d655b', '#4c4f54', '#7a6a58', '#63594f']
const WALLS = ['#d9d2c3', '#c9c2b4', '#b9a58a', '#e2ded4', '#a98f78', '#c4c8c6']

/** A gable end pushed `w` metres long, its ridge along x. */
function gable(w, d, h, rise) {
    const outline = [
        [-d / 2, 0],
        [d / 2, 0],
        [d / 2, h],
        [0, h + rise],
        [-d / 2, h]
    ]
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), {
        bevelEnabled: false,
        depth: w
    })
    return g.translate(0, 0, -w / 2).rotateY(X)
}

/** Places shapes round a building's middle as along, up and out, with its long side along x whichever way it was measured. */
function placer(k, [x, y, w, d, a]) {
    const turned = d > w
    const spot = { at: [x, 0, -y], rot: [0, a * R, 0] }
    const put = (mat, shape, along, up, out, color) => {
        shape.translate(along, up, out)
        if (turned) shape.rotateY(X)
        k.add(mat, shape, { ...spot, color })
    }
    return { deep: turned ? w : d, long: turned ? d : w, put }
}

/** Both slopes of a pitched roof, its ridge cap, gutters and the pipes down from them. */
function pitched(put, { deep, eave, h, long, mat, rise, roof }) {
    const len = Math.hypot(deep / 2, rise) + eave
    const tilt = Math.atan2(rise, deep / 2)
    for (const s of [-1, 1]) {
        put(
            mat,
            box(long + eave * 1.6, 0.16, len).rotateX(s * tilt),
            0,
            h + rise / 2 + 0.1 - (eave * rise) / deep / 2,
            (s * deep) / 4 + s * eave * 0.25,
            roof
        )
        put('steel', box(long + eave * 1.6, 0.18, 0.18), 0, h - 0.05, s * (deep / 2 + eave * 0.7), TRIM)
        for (const u of [-0.5, 0.5])
            put('steel', box(0.13, h, 0.13), u * (long - 0.4), h / 2, s * (deep / 2 + 0.1), TRIM)
    }
    put(
        'steel',
        box(long + eave * 1.6, 0.1, 0.5),
        0,
        h + rise + 0.19,
        0,
        new THREE.Color(roof).lerp(new THREE.Color(TRIM), 0.3)
    )
}

function rollDoor(put, along, wide, high, side, deep, open) {
    const out = side * (deep / 2)
    put('steel', box(wide + 0.5, high + 0.28, 0.12), along, (high + 0.28) / 2, out + side * 0.02, TRIM)
    put('dark', box(wide, high, 0.1), along, high / 2, out + side * 0.06, '#1f2225')
    const shut = open ? high * 0.28 : high
    put('siding', box(wide, shut, 0.08), along, high - shut / 2, out + side * 0.1, DOOR)
    put('steel', cyl(0.24, wide + 0.3, 10).rotateZ(X), along, high + 0.34, out + side * 0.24, '#b9bcbf')
    for (const u of [-0.5, 0.5])
        put('paint', cyl(0.11, 1.1, 8), along + u * (wide + 0.9), 0.55, out + side * 0.75, '#dcb02c')
}

function walkDoor(put, along, side, deep) {
    const out = side * (deep / 2)
    put('steel', box(1.24, 2.3, 0.1), along, 1.15, out + side * 0.03, TRIM)
    put('matte', box(1, 2.1, 0.08), along, 1.05, out + side * 0.08, '#5b6269')
    put('steel', box(1.5, 0.08, 0.9), along, 2.55, out + side * 0.45, FRAME)
}

function windowAt(put, along, up, side, deep, wide = 1.3, high = 1) {
    const out = side * (deep / 2)
    put('steel', box(wide + 0.2, high + 0.2, 0.08), along, up, out + side * 0.03, TRIM)
    put('glass', box(wide, high, 0.07), along, up, out + side * 0.06)
    put('steel', box(0.06, high, 0.08), along, up, out + side * 0.07, TRIM)
}

function coolingUnit(put, along, up, out, size = 1) {
    put('steel', rbox(1.7 * size, 1.1 * size, 1.4 * size, 0.06, 1), along, up + 0.55 * size, out, '#c3c6c7')
    put('dark', cyl(0.48 * size, 0.1, 16), along, up + 1.12 * size, out, '#33373b')
    put('steel', box(1.9 * size, 0.1, 1.6 * size), along, up + 0.03, out, FRAME)
}

/** A metal shop or warehouse: ribbed walls, roll-up doors down its long sides, and what stands on its roof. */
function shop(put, { deep, h, long, r, roof, wall }) {
    const rise = Math.min(2.2, deep * 0.07)
    put('matte', box(long + 1.6, 0.14, deep + 1.6), 0, 0.03, 0, APRON)
    put('siding', gable(long, deep, h, rise), 0, 0, 0, wall)
    put('matte', box(long + 0.1, 0.9, deep + 0.1), 0, 0.45, 0, new THREE.Color(wall).multiplyScalar(0.72))
    pitched(put, { deep, eave: 0.4, h, long, mat: 'roofing', rise, roof })
    const big = h >= 5
    const doors = big ? Math.max(2, Math.round(long / 7)) : Math.max(1, Math.round(long / 9))
    const [wide, high] = big ? [4.3, Math.min(4.8, h - 1)] : [1, 2.1]
    for (const s of [-1, 1])
        for (let i = 0; i < doors; i++) {
            const along = ((i + 0.5) / doors - 0.5) * long
            if (big) rollDoor(put, along, wide, high, s, deep, r() < 0.3)
            else {
                walkDoor(put, along, s, deep)
                windowAt(put, along + 2.1, 1.7, s, deep)
                if (long / doors > 7) windowAt(put, along - 2.1, 1.7, s, deep)
            }
        }
    // Vents along the ridge, clear panels down the slopes, and lamps over the doors
    for (let i = 0; i < Math.floor(long / 9); i++) {
        const along = -long / 2 + 4.5 + i * 9
        put('metal', cyl(0.32, 0.5, 12), along, h + rise + 0.42, 0, '#cfd3d5')
        put('metal', new THREE.SphereGeometry(0.42, 12, 8), along, h + rise + 0.8, 0, '#dfe2e3')
        if (big && i % 2)
            for (const s of [-1, 1]) {
                const tilt = Math.atan2(rise, deep / 2)
                put(
                    'roofing',
                    box(0.95, 0.05, deep * 0.3).rotateX(s * tilt),
                    along + 3,
                    h + rise / 2 + 0.21,
                    (s * deep) / 4,
                    '#e7eef0'
                )
            }
    }
    if (big)
        for (const s of [-1, 1])
            put('light', box(0.5, 0.18, 0.3), long * 0.25, h - 0.5, s * (deep / 2 + 0.2), '#f4f1e4')
    coolingUnit(put, long / 2 - 2.5, 0, deep / 2 + 1.5, 0.8)
}

/** A big flat-roofed building: a low wall round its roof, air units on it, and dock doors. */
function flatRoofed(put, { deep, h, long, r, roof, wall }) {
    put('matte', box(long + 2, 0.14, deep + 2), 0, 0.03, 0, APRON)
    put('siding', box(long, h, deep), 0, h / 2, 0, wall)
    put('matte', box(long - 0.5, 0.1, deep - 0.5), 0, h + 0.02, 0, roof)
    const cap = new THREE.Color(wall).multiplyScalar(0.86)
    for (const s of [-1, 1]) {
        put('steel', box(long + 0.2, 0.55, 0.3), 0, h + 0.2, s * (deep / 2), cap)
        put('steel', box(0.3, 0.55, deep + 0.2), s * (long / 2), h + 0.2, 0, cap)
    }
    for (let i = 0; i < Math.min(16, (long * deep) / 260); i++)
        coolingUnit(put, (r() - 0.5) * (long - 8), h + 0.05, (r() - 0.5) * (deep - 8), 0.9 + r() * 0.7)
    for (let i = 0; i < Math.min(14, (long * deep) / 200); i++)
        put('steel', cyl(0.16, 0.9, 8), (r() - 0.5) * (long - 4), h + 0.5, (r() - 0.5) * (deep - 4), '#9fa4a7')
    const doors = Math.max(2, Math.round(long / 9))
    for (const s of [-1, 1])
        for (let i = 0; i < doors; i++) {
            const along = ((i + 0.5) / doors - 0.5) * long
            if (s > 0 && h > 4) rollDoor(put, along, 3.1, 3.2, s, deep, false)
            else windowAt(put, along, 1.9, s, deep, 2.4, 1.3)
        }
}

/** A house or small office: a shingled roof, windows, a porch. */
function house(put, { deep, h, long, r, roof, wall }) {
    const rise = Math.min(2.6, deep * 0.24)
    const high = Math.max(2.6, h - rise * 0.6)
    put('matte', gable(long, deep, high, rise), 0, 0, 0, wall)
    put('matte', box(long + 0.15, 0.4, deep + 0.15), 0, 0.2, 0, '#8d8a83')
    pitched(put, { deep, eave: 0.6, h: high, long, mat: 'shingle', rise, roof })
    const n = Math.max(2, Math.round(long / 3.4))
    for (const s of [-1, 1])
        for (let i = 0; i < n; i++) {
            const along = ((i + 0.5) / n - 0.5) * long
            if (i === 1) walkDoor(put, along, s, deep)
            else windowAt(put, along, 1.6, s, deep, 1.2, 1.15)
        }
    put('matte', box(0.8, 1.5, 0.8), long * 0.22, high + rise + 0.3, deep * 0.1, '#8a6554')
    if (r() < 0.6) {
        put('shingle', box(long * 0.4, 0.14, 2.3), -long * 0.1, high - 0.15, deep / 2 + 1.1, roof)
        put('matte', box(long * 0.4, 0.16, 2.2), -long * 0.1, 0.1, deep / 2 + 1.1, APRON)
        for (const u of [-0.3, 0.1]) put('matte', box(0.16, high - 0.2, 0.16), u * long, high / 2, deep / 2 + 2.1, TRIM)
    }
}

/** A building of a yard: [x, y, width, depth, degrees, height, roof colour, wall colour]. */
export function yardBuilding(k, size) {
    const [x, y, , , , h, roof, side] = size
    const { deep, long, put } = placer(k, size)
    if (h < 2.6) {
        put('matte', box(long, h, deep), 0, h / 2, 0, roof)
        put('matte', box(long + 0.5, 0.25, deep + 0.5), 0, h, 0, '#a3a198')
        return
    }
    const wall = side ? new THREE.Color(side) : new THREE.Color(roof).lerp(new THREE.Color('#e9e6de'), 0.55)
    shop(put, { deep, h, long, r: dice(Math.abs(Math.round(x * 31 + y * 17)) + 1), roof, wall })
}

/** A neighbour's building, told a house, a shop or a warehouse by its size. Given as a yard's are. */
export function neighborBuilding(k, size) {
    const [x, y, , , , h, top] = size
    const { deep, long, put } = placer(k, size)
    const r = dice(Math.abs(Math.round(x * 13 + y * 29)) + 1)
    const area = long * deep
    const pick = (list) => list[Math.floor(r() * list.length)]
    const pale = new THREE.Color(top)
    if (area < 330 && h < 7.5)
        house(put, {
            deep,
            h: Math.max(3, h),
            long,
            r,
            roof: pale.getHSL({}).l < 0.5 ? pale : pick(ROOFS),
            wall: pick(WALLS)
        })
    else {
        const wall = new THREE.Color(pick(WALLS)).lerp(pale, 0.35)
        const build = area > 2200 || deep > 42 ? flatRoofed : shop
        build(put, { deep, h: Math.max(3.6, h), long, r, roof: pale, wall })
    }
}
