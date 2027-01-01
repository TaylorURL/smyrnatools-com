import * as THREE from 'three'

import { dice } from './DroneShapeUtility'

const SIZE = 256

/** Smooth random values, `cells` across, that meet at the edges so copies of them tile. */
function swell(r, cells) {
    const at = Float32Array.from({ length: cells * cells }, r)
    const ease = (t) => t * t * (3 - 2 * t)
    return (x, y) => {
        const u = (x / SIZE) * cells,
            v = (y / SIZE) * cells,
            i = Math.floor(u),
            j = Math.floor(v),
            s = ease(u - i),
            t = ease(v - j)
        const get = (a, b) => at[((b + cells) % cells) * cells + ((a + cells) % cells)]
        return (
            (get(i, j) * (1 - s) + get(i + 1, j) * s) * (1 - t) + (get(i, j + 1) * (1 - s) + get(i + 1, j + 1) * s) * t
        )
    }
}

let wear
/** What every surface is weathered with, as one small tiling picture: fine grit, soft blotches, small stones, and blades
 *  of grass, each in its own channel. */
function wearMap() {
    if (wear) return wear
    const r = dice(11)
    const [a, b, c, d] = [swell(r, 6), swell(r, 17), swell(r, 43), swell(r, 88)]
    const data = new Uint8Array(SIZE * SIZE * 4)
    // Stones: how near each spot is to the middle of the closest one
    const stones = Array.from({ length: 900 }, () => [r() * SIZE, r() * SIZE, 2.4 + r() * 4.2, 0.55 + r() * 0.45])
    const stone = new Float32Array(SIZE * SIZE)
    for (const [x, y, q, tone] of stones)
        for (let j = -Math.ceil(q); j <= q; j++)
            for (let i = -Math.ceil(q); i <= q; i++) {
                const at = ((Math.round(y + j) + SIZE) % SIZE) * SIZE + ((Math.round(x + i) + SIZE) % SIZE)
                stone[at] = Math.max(stone[at], tone * Math.sqrt(Math.max(0, 1 - (i * i + j * j) / (q * q))))
            }
    const blade = new Float32Array(SIZE * SIZE).fill(0.25)
    for (let n = 0; n < 5200; n++) {
        const lean = (r() - 0.5) * 1.5,
            tone = 0.2 + r() * 0.8,
            long = 5 + r() * 9
        let x = r() * SIZE
        const y = r() * SIZE
        for (let k = 0; k < long; k++) {
            x += lean
            blade[((Math.round(y + k) + SIZE) % SIZE) * SIZE + ((Math.round(x) + SIZE * 4) % SIZE)] = tone
        }
    }
    for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
            const i = y * SIZE + x
            data.set(
                [
                    (c(x, y) * 0.35 + d(x, y) * 0.35 + r() * 0.3) * 255,
                    (a(x, y) * 0.6 + b(x, y) * 0.4) * 255,
                    stone[i] * 255,
                    blade[i] * 255
                ],
                i * 4
            )
        }
    wear = new THREE.DataTexture(data, SIZE, SIZE)
    Object.assign(wear, {
        anisotropy: 8,
        generateMipmaps: true,
        magFilter: THREE.LinearFilter,
        minFilter: THREE.LinearMipmapLinearFilter,
        needsUpdate: true,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping
    })
    return wear
}

/** Hooks a piece of shader into a standard material. `top` goes before it, `color` changes `diffuseColor`, and `bump` returns
 *  how far its surface is raised at a point, in metres. `map` takes the place of reading its picture. */
function shaded(material, name, { bump = '', color = '', map = '', rough = '', top = '', uniforms = {} }) {
    material.customProgramCacheKey = () => name
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, { wear: { value: wearMap() } }, uniforms)
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vAt;\nvarying vec3 vOut;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;\nvOut = normal;')
        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
                varying vec3 vAt;
                varying vec3 vOut;
                uniform sampler2D wear;
                vec4 wrapped(vec3 at, vec3 out_) {
                    vec3 w = pow(abs(out_), vec3(4.0));
                    w /= w.x + w.y + w.z + 1e-5;
                    return texture2D(wear, at.zy) * w.x + texture2D(wear, at.xz) * w.y + texture2D(wear, at.xy) * w.z;
                }
                // Tilts a surface by how its height changes one pixel across and one up
                vec3 raised(vec3 at, vec3 n, vec2 rise, float face) {
                    vec3 sx = dFdx(at), sy = dFdy(at);
                    vec3 r1 = cross(sy, n), r2 = cross(n, sx);
                    float det = dot(sx, r1) * face;
                    return normalize(abs(det) * n - sign(det) * (rise.x * r1 + rise.y * r2));
                }
                ${top}
                ${
                    bump &&
                    `float high(vec3 at, vec3 out_) {
                    ${bump}
                }`
                }`
            )
            .replace('#include <map_fragment>', map || '#include <map_fragment>')
            .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`)
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`)
            .replace(
                '#include <normal_fragment_maps>',
                `#include <normal_fragment_maps>
                ${
                    bump
                        ? `float here = high(vAt, vOut);
                normal = raised(-vViewPosition, normal, vec2(high(vAt + dFdx(vAt), vOut), high(vAt + dFdy(vAt), vOut)) - here, faceDirection);`
                        : ''
                }`
            )
    }
    return material
}

/** Dirt, streaks and a little roughness over a painted or cast surface, heavier toward the ground. `grime` is how much. */
export function weathered(material, grime, { foot = 0.3, ribs = 0, scale = 0.22, stones = 0 } = {}) {
    const g = (value) => value.toFixed(4)
    const rough = grime < 0.25 ? 0 : grime * grime * 0.22
    return shaded(material, `weathered ${grime} ${foot} ${ribs} ${scale} ${stones}`, {
        bump: rough
            ? `vec4 fine = wrapped(at * ${g(scale)}, out_);
            return (fine.r - 0.5) * ${g(rough)} + fine.b * ${g(stones * 0.16)};`
            : '',
        color: `
            vec4 wide = wrapped(vAt * ${g(scale * 0.23)}, vOut);
            vec4 fine = wrapped(vAt * ${g(scale)}, vOut);
            float streak = texture2D(wear, vec2((vAt.x + vAt.z) * 0.16, vAt.y * 0.012)).r;
            float upright = 1.0 - abs(vOut.y);
            float worn = (wide.g - 0.5) * 1.1 + (fine.r - 0.5) * 0.8 + (streak - 0.5) * upright * 1.1;
            diffuseColor.rgb *= 1.0 + worn * ${g(grime)} + (fine.b - 0.35) * ${g(stones)};
            float foot = 1.0 - smoothstep(0.0, 1.7, vAt.y + (wide.g - 0.5) * 1.2);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.66, 0.61, 0.54), foot * ${g(foot)});
            ${
                ribs
                    ? `vec2 along = length(vOut.xz) > 0.02 ? normalize(vec2(-vOut.z, vOut.x)) : vec2(0.0);
            float across = dot(vAt.xz, along) / ${g(ribs)};
            float rib = smoothstep(0.28, 0.42, abs(fract(across) - 0.5)) * (1.0 - smoothstep(0.25, 0.7, fwidth(across)));
            diffuseColor.rgb *= 1.0 - rib * 0.1;`
                    : ''
            }`,
        rough: `roughnessFactor = clamp(roughnessFactor + worn * ${g(grime * 0.6)} + foot * 0.25, 0.05, 1.0);`
    })
}

const FADE = `vec2 in_ = size * 0.5 - abs(vAt.xz);
            diffuseColor.a *= smoothstep(0.0, 7.0, min(in_.x, in_.y) + (wide.g - 0.5) * 5.0);`
/** Land laid from its survey picture: its broad colours only, since up close the picture is a blur of whatever was parked
 *  there, with grass and bare ground meeting at a ragged edge instead. */
const LAID = `vec2 stray = vec2(texture2D(wear, vAt.xz * 0.07).r, texture2D(wear, vAt.zx * 0.083).r) - 0.5;
            vec2 drift = vec2(texture2D(wear, vAt.xz * 0.017).g, texture2D(wear, vAt.zx * 0.019).g) - 0.5;
            vec2 from = vMapUv + (stray * 1.6 + drift * 5.0) / SPAN;
            vec3 broad = texture2D(map, from, 2.6).rgb;
            vec3 exact = texture2D(map, from, 0.6).rgb;
            vec2 under = vAt.xz / SPAN + 0.5 + (stray * 2.2 + drift * 3.0) / SPAN;
            float leafy = smoothstep(0.004, 0.022, broad.g - max(broad.r, broad.b) + stray.x * 0.012);
            float sod = max(smoothstep(0.38, 0.56, texture2D(mask, under).b), leafy);
            vec3 soil = mix(broad, exact, 0.4);
            soil = mix(soil, vec3(dot(soil, vec3(0.33, 0.5, 0.17))) * vec3(1.05, 1.0, 0.92), 0.55);
            soil = mix(max(soil, vec3(0.2, 0.19, 0.17)), vec3(0.36, 0.345, 0.31), 0.4);
            vec3 green = mix(mix(broad, exact, 0.35), vec3(0.135, 0.165, 0.06) * (0.55 + 1.5 * min(0.2, dot(broad, vec3(0.33, 0.5, 0.17))) / 0.2), 0.5);
            float laid = 1.0 - smoothstep(0.3, 0.6, texture2D(mask, vAt.xz / SPAN + 0.5).g);
            diffuseColor.rgb *= mix(texture2D(map, vMapUv).rgb, mix(soil, green, sod), laid);`
/** Water standing on a yard, and the darker damp round it. Dry grass takes none. */
const PUDDLES = `float lettered = smoothstep(0.45, 0.7, dot(diffuseColor.rgb, vec3(0.33)));
            float puddle = standing(vAt.xz) * (1.0 - grassy) * (1.0 - lettered * 0.75);
            float soaked = smoothstep(0.18, 0.52, damp(vAt.xz)) * (1.0 - grassy);
            diffuseColor.rgb *= 1.0 - soaked * 0.2;
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.34 + vec3(0.105, 0.125, 0.15), puddle);`
/** Ground seen from near and far: a picture with real grit, stones and grass laid into it. `mask` says where there is
 *  shade under trees (red), water (green) and grass (blue) over land `span` metres across. `fade` is a yard's `[width, depth]`
 *  when its edge should melt into the land round it, and `puddles` a picture of where water lies on it. */
export function groundSurface(material, { clock, fade, mask, puddles, span = 1 } = {}) {
    if (fade) material.transparent = true
    return shaded(material, mask ? 'land' : fade ? 'yard' : 'ground', {
        bump: `vec4 fine = texture2D(wear, at.xz * 0.11);
            ${mask ? 'vec4 cover = texture2D(mask, at.xz / SPAN + 0.5);'.replace('SPAN', span.toFixed(1)) : ''}
            float rough = ${mask ? 'mix(fine.r * 0.022 + fine.b * 0.024, fine.a * 0.16, cover.b)' : 'fine.r * 0.022 + fine.b * 0.024'};
            ${fade ? 'rough *= 1.0 - standing(at.xz);' : ''}
            return ${mask ? 'mix(rough, waves(at.xz) * 0.5, smoothstep(0.35, 0.65, cover.g))' : 'rough'};`,
        color: `
            vec4 near = texture2D(wear, vAt.xz * 0.11);
            vec4 wide = texture2D(wear, vAt.xz * 0.019);
            vec4 close = texture2D(wear, vAt.zx * 0.47);
            ${
                mask
                    ? `vec4 land = texture2D(mask, vAt.xz / ${span.toFixed(1)} + 0.5);
            float wet = smoothstep(0.35, 0.65, land.g);
            float grassy = land.b * (1.0 - wet);`
                    : 'float grassy = smoothstep(0.02, 0.12, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));\nfloat wet = 0.0;'
            }
            float grit = (near.r - 0.5) * 0.09 + (near.b - 0.32) * 0.07 + (close.r - 0.5) * 0.17 + (close.b - 0.32) * 0.1 + (wide.g - 0.5) * 0.2;
            float turf = (near.a - 0.42) * 0.62 + (wide.g - 0.5) * 0.5;
            diffuseColor.rgb *= 1.0 + mix(grit, turf, grassy) * (1.0 - wet);
            ${fade ? PUDDLES : ''}
            ${fade ? FADE : ''}
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.86, 0.9), wet);`,
        map: mask ? LAID.replaceAll('SPAN', span.toFixed(1)) : '',
        rough: `roughnessFactor = mix(roughnessFactor, ${fade ? '0.05, puddle' : '0.14, wet'});`,
        top: mask
            ? `uniform sampler2D mask;
            uniform float clock;
            float waves(vec2 at) {
                return texture2D(wear, at * 0.021 + clock * vec2(0.006, 0.004)).g * 0.6
                    + texture2D(wear, at * 0.063 - clock * vec2(0.009, 0.013)).r * 0.4;
            }`
            : fade
              ? `uniform vec2 size;
            uniform sampler2D puddles;
            float damp(vec2 at) {
                return texture2D(puddles, vec2(at.x, -at.y) / size + 0.5).r
                    + (texture2D(wear, at * 0.033).g - 0.5) * 0.75 + (texture2D(wear, at * 0.11).r - 0.5) * 0.1;
            }
            float standing(vec2 at) {
                return smoothstep(0.5, 0.56, damp(at));
            }`
              : '',
        uniforms: mask
            ? { clock, mask: { value: mask } }
            : fade
              ? { puddles: { value: puddles }, size: { value: new THREE.Vector2(...fade) } }
              : {}
    })
}

/** Washout water: milky and murky, paler where the slurry has settled, and stirred by `clock`. */
export function poolSurface(material, clock) {
    return shaded(material, 'pool', {
        bump: `return (texture2D(wear, at.xz * 0.05 + clock * vec2(0.008, 0.005)).g
                + texture2D(wear, at.xz * 0.14 - clock * vec2(0.011, 0.007)).r * 0.35) * 0.055;`,
        color: `
            float cloud = texture2D(wear, vAt.xz * 0.027).g;
            float silt = texture2D(wear, vAt.xz * 0.041).g;
            vec3 dull = vec3(dot(diffuseColor.rgb, vec3(0.33, 0.5, 0.17)));
            diffuseColor.rgb = mix(dull, diffuseColor.rgb, 0.62) * (0.42 + cloud * 0.5);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.49, 0.44), smoothstep(0.45, 0.9, silt) * 0.24);`,
        rough: 'roughnessFactor = 0.07 + smoothstep(0.5, 0.78, silt) * 0.25;',
        top: 'uniform float clock;',
        uniforms: { clock }
    })
}

/** A pond's water, laid thin over the picture of it so that it keeps its real colour, with light ripples run by `clock`. */
export function pondSurface(material, clock) {
    return shaded(material, 'pond', {
        bump: `return (texture2D(wear, at.xz * 0.11 + clock * vec2(0.012, 0.007)).r
                + texture2D(wear, at.xz * 0.19 - clock * vec2(0.009, 0.013)).r) * 0.022;`,
        color: 'diffuseColor.rgb *= 0.9 + 0.2 * texture2D(wear, vAt.xz * 0.006).g;',
        rough: 'roughnessFactor = 0.12;',
        top: 'uniform float clock;',
        uniforms: { clock }
    })
}

/** An open sky to light the scene by: blue overhead, bright at the edge, warm ground below. */
export function skyLight(renderer) {
    const scene = new THREE.Scene()
    const sky = new THREE.Mesh(
        new THREE.SphereGeometry(50, 32, 24),
        new THREE.ShaderMaterial({
            fragmentShader: `varying vec3 vAt;
                void main() {
                    vec3 at = normalize(vAt);
                    vec3 up = mix(vec3(1.0, 1.02, 1.05), vec3(0.24, 0.46, 0.92), pow(max(at.y, 0.0), 0.55));
                    vec3 down = mix(vec3(0.62, 0.58, 0.5), vec3(0.2, 0.19, 0.16), min(1.0, -at.y * 2.5));
                    float sun = pow(max(dot(at, normalize(vec3(0.45, 0.76, 0.45))), 0.0), 180.0);
                    gl_FragColor = vec4((at.y > 0.0 ? up : down) + sun * 9.0, 1.0);
                }`,
            side: THREE.BackSide,
            vertexShader:
                'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
        })
    )
    scene.add(sky)
    const maker = new THREE.PMREMGenerator(renderer)
    const { texture } = maker.fromScene(scene, 0.02)
    maker.dispose()
    sky.geometry.dispose()
    sky.material.dispose()
    return texture
}
