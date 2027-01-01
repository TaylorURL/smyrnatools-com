import { useCallback, useEffect, useRef, useState } from 'react'

import { useIsMobile } from '../devices/useIsMobile'
import { useReducedMotion } from '../motion/useReducedMotion'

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

function applyTheme(scene) {
    const root = document.documentElement
    const styles = getComputedStyle(root)
    const colors = Object.fromEntries(
        Object.entries(STAGE_TOKENS).map(([stage, token]) => [stage, styles.getPropertyValue(token).trim()])
    )
    scene.setTheme(colors, root.classList.contains('dark'))
}

/** Runs one 3D scene in a box on the page, `Scene` being its class: kept to the box's size and the theme, and resting while
 *  it is scrolled out of view. `label` gives each label's ref by its key. */
export default function useDroneCanvas(Scene, { inPage, onHold, onPick }) {
    const small = useIsMobile()
    const reduced = useReducedMotion()
    const boxRef = useRef(null)
    const canvasRef = useRef(null)
    const sceneRef = useRef(null)
    const pick = useRef(onPick)
    pick.current = onPick
    const hold = useRef(onHold)
    hold.current = onHold
    const [state, setState] = useState('loading')

    useEffect(() => {
        let scene
        try {
            scene = new Scene(canvasRef.current, {
                inPage,
                onHold: (on) => hold.current?.(on),
                onPick: (found) => pick.current(found),
                reduced,
                small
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
    }, [Scene, inPage, reduced, small])

    const label = useCallback(
        (key) => (el) => {
            const labels = sceneRef.current?.labels
            if (!labels) return
            if (el) labels.set(key, el)
            else labels.delete(key)
        },
        []
    )
    return { boxRef, canvasRef, label, sceneRef, state }
}
