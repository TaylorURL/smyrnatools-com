import * as THREE from 'three'

import { bar, cyl, dice, Kit } from './DroneShapeUtility'

/** The height trees are modeled at, in metres, before each is sized to its own. */
const TALL = 10
/** Where each kind of leaf sits across the leaf picture, and a solid patch of it for the dark inside of a crown. */
const CELL = { broad: 0, pine: 1 / 3, shade: 2 / 3 }

/** Sprays of leaves and of pine needles, drawn light so each tree can tint its own. */
function leafPicture() {
    const cv = document.createElement('canvas')
    cv.width = 768
    cv.height = 256
    const c = cv.getContext('2d')
    const r = dice(21)
    for (let i = 0; i < 1150; i++) {
        const a = r() * 6.3,
            q = Math.sqrt(r()) * (104 + Math.sin(a * 5) * 10)
        c.save()
        c.translate(128 + Math.cos(a) * q, 128 + Math.sin(a) * q)
        c.rotate(r() * 6.3)
        // Leaves drawn first lie deepest in the spray, in the dark
        const tone = 78 + (i / 1150) * 74 + r() * 92
        c.fillStyle = `rgb(${tone * 0.94},${tone},${tone * 0.86})`
        c.beginPath()
        c.ellipse(0, 0, 5.5 + r() * 5.5, 2.5 + r() * 2.4, 0, 0, 7)
        c.fill()
        c.restore()
    }
    c.lineCap = 'round'
    for (let i = 0; i < 46; i++) {
        const x = 384 + (r() - 0.5) * 190,
            y = 128 + (r() - 0.5) * 190
        for (let j = 0; j < 20; j++) {
            const a = r() * 6.3,
                tone = 110 + r() * 125
            c.strokeStyle = `rgb(${tone * 0.9},${tone},${tone * 0.84})`
            c.lineWidth = 3.2
            c.beginPath()
            c.moveTo(x, y)
            c.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26)
            c.stroke()
        }
    }
    c.fillStyle = '#9ea392'
    c.fillRect(512, 0, 256, 256)
    for (let i = 0; i < 900; i++) {
        const tone = 70 + r() * 130
        c.fillStyle = `rgb(${tone * 0.94},${tone},${tone * 0.86})`
        c.fillRect(512 + r() * 250, r() * 250, 7, 5)
    }
    const map = new THREE.CanvasTexture(cv)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 4
    return map
}

/** What leaves are drawn with. They are lit as the round crown they make up, from whichever side they are seen, and stir
 *  a little by `clock`. */
export function leafMaterial(clock) {
    const material = new THREE.MeshStandardMaterial({
        alphaTest: 0.42,
        map: leafPicture(),
        roughness: 0.86,
        side: THREE.DoubleSide,
        vertexColors: true
    })
    material.onBeforeCompile = (shader) => {
        shader.uniforms.clock = clock
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nuniform float clock;')
            .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                #ifdef USE_INSTANCING
                    float sway = position.y * 0.008 * sin(clock * 1.3 + instanceMatrix[3].x * 0.07 + instanceMatrix[3].z * 0.05 + position.x * 0.6);
                    transformed.x += sway;
                    transformed.z += sway * 0.6;
                #endif`
            )
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <normal_fragment_begin>',
            THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')
        )
    }
    return material
}

/** Puts a shape's picture coordinates into one cell of the leaf picture. */
function cell(shape, kind, inset = 0) {
    const { uv } = shape.attributes
    for (let i = 0; i < uv.count; i++)
        uv.setXY(i, CELL[kind] + (inset + uv.getX(i) * (1 - inset * 2)) / 3, inset + uv.getY(i) * (1 - inset * 2))
    return shape
}

/** Points every normal of a shape out from the middle of its crown. */
function lit(shape, [x, y, z]) {
    const { normal, position } = shape.attributes
    const out = new THREE.Vector3()
    for (let i = 0; i < position.count; i++) {
        out.set(position.getX(i) - x, (position.getY(i) - y) * 0.9 + 0.9, position.getZ(i) - z).normalize()
        normal.setXYZ(i, out.x, out.y, out.z)
    }
    return shape
}

/** One broad tree, pine or bush: a trunk, limbs, a dark middle and `sprays` of leaves over it. */
function model(kind, seed, sprays) {
    const k = new Kit()
    const r = dice(seed)
    const pine = kind === 'pine'
    const [low, wide] = { broad: [0.3, 3.3], bush: [0.05, 4.6], pine: [0.42, 2.1] }[kind]
    const base = TALL * low
    const high = TALL - base
    const leaf = pine ? 'pine' : 'broad'
    if (kind !== 'bush') {
        k.add('bark', cyl(pine ? 0.2 : 0.26, TALL * 0.72, 6, 0.09), { at: [0, TALL * 0.36, 0], color: '#6a5947' })
        if (sprays > 12)
            for (let i = 0; i < 5; i++) {
                const a = i * 2.4 + r()
                const y = base + high * (0.02 + i * 0.1)
                k.add(
                    'bark',
                    bar([0, y - 0.9, 0], [Math.cos(a) * wide * 0.6, y + 0.7, Math.sin(a) * wide * 0.6], 0.07, 4),
                    {
                        color: '#5f4f40'
                    }
                )
            }
    }
    // How wide the crown is at a height from 0 at its foot to 1 at its top
    const girth = (t) =>
        pine ? wide * (1 - t) ** 0.7 * (0.55 + t * 0.6) + 0.25 : wide * Math.sqrt(Math.max(0, 1 - (t * 1.9 - 0.9) ** 2))
    const middle = [0, base + high * (pine ? 0.3 : 0.48), 0]
    const shade = (x, y, z) => {
        const t = (y - base) / high
        return (0.5 + 0.62 * Math.max(0, Math.min(1, t))) * (0.78 + 0.22 * Math.min(1, Math.hypot(x, z) / wide))
    }
    const lumps = pine
        ? [
              [0.16, 0.72],
              [0.48, 0.66],
              [0.76, 0.5]
          ]
        : [
              [0.36, 0.78],
              [0.66, 0.66]
          ]
    for (const [t, q] of lumps) {
        const a = r() * 6.3
        const g = girth(t)
        const core = new THREE.IcosahedronGeometry(1, sprays > 12 ? 1 : 0).scale(
            g * q,
            high * (pine ? 0.17 : 0.27),
            g * q
        )
        core.translate(Math.cos(a) * g * 0.14, base + high * t, Math.sin(a) * g * 0.14)
        k.add('leaf', lit(cell(core, 'shade', 0.1), middle), {
            color: '#a9ad9c',
            shade: (x, y, z) => shade(x, y, z) * 0.8,
            uv: true
        })
    }
    for (let i = 0; i < sprays; i++) {
        const t = ((i + 0.5) / sprays) * 0.94 + 0.03
        const a = i * 2.39996 + r() * 0.5
        const g = girth(t) * (0.66 + r() * 0.34)
        const size = (pine ? 2 : 2.5) * (0.8 + r() * 0.5) * (sprays > 12 ? 1 : 1.75) * (kind === 'bush' ? 1.25 : 1)
        const card = cell(new THREE.PlaneGeometry(size, size), leaf, 0.02)
        card.rotateX(-0.5 - r() * 0.9).rotateZ(r() * 1.2 - 0.6)
        card.rotateY(Math.PI / 2 - a)
        card.translate(Math.cos(a) * g, base + high * t, Math.sin(a) * g)
        k.add('leaf', lit(card, middle), { color: new THREE.Color().setScalar(0.86 + r() * 0.24), shade, uv: true })
    }
    return k.done()
}

/** A clump of long grass. */
function tuft(seed) {
    const k = new Kit()
    const r = dice(seed)
    for (let i = 0; i < 16; i++) {
        const a = r() * 6.3
        const [x, z] = [Math.cos(a), Math.sin(a)]
        const [out, up, wide] = [r() * 4, TALL * (0.5 + r() * 0.5), 0.5 + r() * 0.4]
        const lean = out + 1.5 + r() * 4
        const blade = new THREE.BufferGeometry()
        blade.setAttribute(
            'position',
            new THREE.Float32BufferAttribute(
                [
                    x * out - z * wide,
                    0,
                    z * out + x * wide,
                    x * out + z * wide,
                    0,
                    z * out - x * wide,
                    x * lean,
                    up,
                    z * lean
                ],
                3
            )
        )
        blade.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, x * 0.4, 0.9, z * 0.4], 3))
        blade.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2))
        k.add('leaf', cell(blade, 'shade', 0.1), { shade: (_, y) => 0.7 + (y / TALL) * 0.9, uv: true })
    }
    return k.done()
}

let models
/** Each kind of tree, twice over so neighbours differ, as modeled near and far. */
function treeModels() {
    models ||= {
        ...Object.fromEntries(
            ['broad', 'pine', 'bush'].map((kind, n) => [
                kind,
                { far: [model(kind, 31 + n, 12)], near: [model(kind, 41 + n, 46), model(kind, 51 + n, 42)] }
            ])
        ),
        tuft: { far: [tuft(61)], near: [tuft(61), tuft(62)] }
    }
    return models
}

const GREEN = {
    broad: [0.225, 0.07, 0.36, 0.33],
    bush: [0.2, 0.08, 0.34, 0.33],
    pine: [0.27, 0.05, 0.3, 0.27],
    tuft: [0.19, 0.07, 0.3, 0.42]
}

/** Every tree of a place as few draws. `trees` holds `{ h, kind, near, x, y, z }` in the place's own metres. */
export function plantTrees(trees, materials, seed = 1) {
    const group = new THREE.Group()
    const r = dice(seed)
    const sets = new Map()
    for (const tree of trees) {
        const { far, near } = treeModels()[tree.kind || 'broad']
        const shapes = tree.near ? near[Math.floor(r() * near.length)] : far[0]
        if (!sets.has(shapes)) sets.set(shapes, [])
        sets.get(shapes).push(tree)
    }
    const m = new THREE.Matrix4()
    const at = new THREE.Vector3()
    const size = new THREE.Vector3()
    const turned = new THREE.Quaternion()
    const up = new THREE.Vector3(0, 1, 0)
    const color = new THREE.Color()
    for (const [shapes, list] of sets) {
        const placed = list.map(({ h, kind = 'broad', x, y = 0, z }) => {
            const tall = h / TALL
            const wide = Math.min(1.7, Math.max(kind === 'tuft' ? 0 : 0.3, tall * (0.85 + r() * 0.35)))
            const [hue, spread, rich, light] = GREEN[kind]
            turned.setFromAxisAngle(up, r() * 6.3)
            return {
                m: m.clone().compose(at.set(x, y, z), turned, size.set(wide, tall, wide)),
                tint: color.setHSL(hue + (r() - 0.5) * spread, rich + r() * 0.14, light + (r() - 0.5) * 0.09).clone()
            }
        })
        for (const [name, shape] of Object.entries(shapes)) {
            const mesh = new THREE.InstancedMesh(shape, materials[name], list.length)
            placed.forEach((one, i) => {
                mesh.setMatrixAt(i, one.m)
                mesh.setColorAt(i, name === 'leaf' ? one.tint : color.setScalar(0.85))
            })
            Object.assign(mesh, { castShadow: list[0].near, frustumCulled: false, receiveShadow: true })
            mesh.userData.shared = true
            group.add(mesh)
        }
    }
    return group
}
