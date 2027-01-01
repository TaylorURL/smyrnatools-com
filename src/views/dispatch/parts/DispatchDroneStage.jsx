import React, { useEffect, useMemo, useRef, useState } from 'react'

import { STAGE_FILL_CLS } from '../../../constants/dispatch/DispatchStageConstants'
import { useIsMobile } from '../../../hooks/devices/useIsMobile'
import { useReducedMotion } from '../../../hooks/motion/useReducedMotion'
import { elapsedMs, formatElapsed, timerState } from '../../../utils/dispatch/DispatchTimerUtility'
import { DroneScene } from '../../../utils/dispatch/drone/DroneSceneUtility'

/** The theme's colour behind each stage's trucks in the scene. */
const STAGE_TOKENS = {
    idle: '--stage-idle',
    loading: '--stage-loading',
    parked: '--stage-idle',
    site: '--stage-site',
    slumping: '--stage-slumping',
    ticketed: '--stage-ticketed',
    toJob: '--stage-road',
    toPlant: '--stage-return',
    transit: '--stage-road',
    yard: '--stage-idle'
}
const FADE_MS = 200
const TAG_CLS = 'pointer-events-none absolute left-0 top-0 opacity-0'

function applyTheme(scene) {
    const root = document.documentElement
    const styles = getComputedStyle(root)
    const colors = Object.fromEntries(
        Object.entries(STAGE_TOKENS).map(([stage, token]) => [stage, styles.getPropertyValue(token).trim()])
    )
    scene.setTheme(colors, root.classList.contains('dark'))
}

/** Every truck a plant has in its yard or on the road, each with its stage and, in the yard, its clock. */
export function trucksAt({ rotation, yard }, showParked) {
    const found = new Map()
    const add = (truck, stage) => {
        if (!found.has(truck.samsara_id)) found.set(truck.samsara_id, { stage, truck })
    }
    const clocks = new Set(yard.clocks.map((truck) => truck.samsara_id))
    for (const { stage, truck } of rotation?.trucks || []) add(truck, stage)
    for (const truck of rotation?.transitTrucks || []) add(truck, 'transit')
    for (const truck of yard.clocks) add(truck, 'yard')
    if (showParked) for (const truck of yard.parked) add(truck, 'parked')
    return [...found.values()].map((item) => ({ ...item, onClock: clocks.has(item.truck.samsara_id) }))
}

/** A truck's number, always over it, with its time in the yard beside it where there is room. */
function TruckTag({ innerRef, item, now, small }) {
    const { onClock, stage, truck } = item
    const ms = onClock ? elapsedMs(truck.timer_started_at, now) : null
    const over = ms !== null && timerState(ms) === 'over'
    return (
        <div ref={innerRef} className={TAG_CLS}>
            <div
                className={`flex -translate-x-1/2 -translate-y-full items-center gap-1 whitespace-nowrap rounded-[3px] border bg-bg-primary leading-none ${small ? 'px-0.5 py-px text-[9px]' : 'px-1 py-0.5 text-[12px]'} ${over ? 'border-status-danger' : 'border-border-medium'}`}
            >
                <span
                    aria-hidden="true"
                    className={`h-2 w-1 shrink-0 rounded-[1px] ${STAGE_FILL_CLS[stage] || 'bg-border-medium'}`}
                />
                <span className={`font-mono font-medium ${over ? 'text-status-danger' : 'text-text-primary'}`}>
                    {truck.truck_name}
                </span>
                {ms !== null && !small && (
                    <span
                        className={`tabular-nums ${over ? 'font-semibold text-status-danger' : 'text-text-secondary'}`}
                    >
                        {formatElapsed(ms)}
                    </span>
                )}
            </div>
        </div>
    )
}

/** The 3D model of one plant, or of every plant when `code` is null, with its trucks where their stages put them. */
export default function DispatchDroneStage({
    camera,
    code,
    inPage,
    next,
    now,
    onPlant,
    onTruck,
    rows,
    showParked,
    words
}) {
    const isMobile = useIsMobile()
    const reduced = useReducedMotion()
    const boxRef = useRef(null)
    const canvasRef = useRef(null)
    const sceneRef = useRef(null)
    const picks = useRef({})
    picks.current = { onPlant, onTruck }
    const [state, setState] = useState('loading')
    const [shown, setShown] = useState(code)

    const plants = useMemo(
        () =>
            rows.map((row) => ({
                code: row.code,
                done: row.ordered?.total ? 1 - Math.max(0, row.ordered.remaining) / row.ordered.total : 0,
                flash: row.flash,
                items: trucksAt(row, showParked),
                name: row.plant.plant_name,
                off: row.shutDown
            })),
        [rows, showParked]
    )
    const standing = JSON.stringify(
        plants.map(({ code: at, done, flash, items, off }) => ({
            code: at,
            done,
            flash,
            off,
            trucks: items.map(({ stage, truck }) => ({ id: truck.samsara_id, stage }))
        }))
    )

    useEffect(() => {
        let scene
        try {
            scene = new DroneScene(canvasRef.current, {
                inPage,
                onPick: (pick) => {
                    if (pick?.plant) picks.current.onPlant(pick.plant)
                    else picks.current.onTruck(pick?.truck || null)
                },
                reduced,
                small: isMobile
            })
        } catch {
            setState('failed')
            return undefined
        }
        sceneRef.current = scene
        applyTheme(scene)
        const themes = new MutationObserver(() => applyTheme(scene))
        themes.observe(document.documentElement, { attributeFilter: ['class'] })
        const sizes = new ResizeObserver(([{ contentRect }]) => scene.resize(contentRect.width, contentRect.height))
        // Nothing is drawn while it is scrolled out of view
        const sight = new IntersectionObserver(([{ isIntersecting }]) => (scene.seen = isIntersecting))
        sight.observe(boxRef.current)
        scene.ready
            .then(() => {
                if (scene.stopped) return
                sizes.observe(boxRef.current)
                setState('ready')
            })
            .catch(() => !scene.stopped && setState('failed'))
        return () => {
            themes.disconnect()
            sight.disconnect()
            sizes.disconnect()
            scene.stop()
            sceneRef.current = null
            setState('loading')
        }
    }, [inPage, isMobile, reduced])

    useEffect(() => {
        if (state === 'ready') sceneRef.current.setPlants(JSON.parse(standing))
    }, [standing, state])
    useEffect(() => {
        if (state !== 'ready') return
        sceneRef.current.motion = camera
        sceneRef.current.setWords(words)
    }, [camera, words, state])

    // The picture fades out, the scene moves, and it fades back in over the next plant.
    useEffect(() => {
        if (code === shown) return undefined
        const id = setTimeout(() => setShown(code), FADE_MS)
        return () => clearTimeout(id)
    }, [code, shown])
    useEffect(() => {
        if (state === 'ready') sceneRef.current.look(shown)
    }, [shown, state])
    useEffect(() => {
        if (state !== 'ready' || !next) return undefined
        const id = setTimeout(() => sceneRef.current?.prepare(next), 2500)
        return () => clearTimeout(id)
    }, [next, state])

    const label = (key) => (el) => {
        const labels = sceneRef.current?.labels
        if (!labels) return
        if (el) labels.set(key, el)
        else labels.delete(key)
    }
    const visible = state === 'ready' && shown === code
    return (
        <div ref={boxRef} className="absolute inset-0 overflow-hidden bg-bg-tertiary">
            <div
                className={`absolute inset-0 transition-opacity duration-200 ease-out motion-reduce:transition-none ${visible ? 'opacity-100' : 'opacity-0'}`}
            >
                <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />
                {state === 'ready' && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                        {plants
                            .filter((plant) => !shown || plant.code === shown)
                            .flatMap(({ items }) => items)
                            .map((item) => (
                                <TruckTag
                                    key={item.truck.samsara_id}
                                    innerRef={label(`truck|${item.truck.samsara_id}`)}
                                    item={item}
                                    now={now}
                                    small={!shown}
                                />
                            ))}
                        {!shown &&
                            plants.map((plant) => (
                                <div key={plant.code} ref={label(`plant|${plant.code}`)} className={TAG_CLS}>
                                    <div className="flex items-baseline gap-1 whitespace-nowrap rounded-[3px] bg-bg-primary px-1 text-[12px] leading-4 text-text-primary max-md:text-[9px]">
                                        <span className="font-mono">{plant.code}</span>
                                        <span className="font-semibold max-md:hidden">{plant.name}</span>
                                    </div>
                                </div>
                            ))}
                    </div>
                )}
            </div>
            {state === 'failed' && (
                <p className="absolute inset-0 m-0 flex items-center justify-center p-6 text-center text-sm text-text-secondary">
                    This browser can’t draw the 3D plants. Everything here is also on the Live tab.
                </p>
            )}
            {state === 'loading' && (
                <p
                    role="status"
                    className="absolute inset-0 m-0 flex items-center justify-center text-sm text-text-secondary"
                >
                    Flying to the plant
                </p>
            )}
        </div>
    )
}
