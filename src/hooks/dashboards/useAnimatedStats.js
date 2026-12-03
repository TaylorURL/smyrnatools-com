import { useEffect, useRef, useState } from 'react'

import { INITIAL_STATS } from '../../constants/dashboards/DashboardConstants'
import { useReducedMotion } from '../motion/useReducedMotion'

/** Counts dashboard numbers up from zero, once per region, after the region's plants load. Later
 *  updates apply at once; with reduced motion there is no animation. */
export function useAnimatedStats(stats, regionPlantsLoaded, dashboardRegionCode) {
    const [animatedStats, setAnimatedStats] = useState(null)
    const animationRef = useRef(null)
    const animationStateRef = useRef({ hasAnimated: false })
    const statsRef = useRef(stats)
    const reducedMotion = useReducedMotion()
    useEffect(() => {
        statsRef.current = stats
    }, [stats])
    // Not keyed on `stats`: the running loop reads new values from statsRef, and restarting it
    // would reset the numbers to zero on every refresh.
    useEffect(() => {
        const state = animationStateRef.current
        if (!regionPlantsLoaded) {
            state.hasAnimated = false
            setAnimatedStats(null)
            return undefined
        }
        if (reducedMotion) {
            state.hasAnimated = true
            setAnimatedStats(statsRef.current)
            return undefined
        }
        state.hasAnimated = false
        const duration = 1200
        const startTime = performance.now()
        // Scales every number in the stats object by the progress, keeping its shape. Arrays are
        // lists, not counts, so they pass through.
        const animateFromZero = (target, eased) => {
            if (target === null || target === undefined) return target
            if (typeof target !== 'object') {
                return typeof target === 'number' ? Math.round(target * eased) : target
            }
            if (Array.isArray(target)) return target
            const result = {}
            for (const key in target) {
                result[key] = animateFromZero(target[key], eased)
            }
            return result
        }
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime
            const progress = Math.min(elapsed / duration, 1)
            const eased = 1 - Math.pow(1 - progress, 3)
            setAnimatedStats(animateFromZero(statsRef.current, eased))
            if (progress < 1) {
                animationRef.current = requestAnimationFrame(animate)
            } else {
                state.hasAnimated = true
                animationRef.current = null
                setAnimatedStats(statsRef.current)
            }
        }
        animationRef.current = requestAnimationFrame(animate)
        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current)
                animationRef.current = null
            }
        }
    }, [regionPlantsLoaded, dashboardRegionCode, reducedMotion])
    // Once the count-up has landed, later refreshes apply straight through.
    useEffect(() => {
        if (animationStateRef.current.hasAnimated && regionPlantsLoaded) setAnimatedStats(stats)
    }, [stats, regionPlantsLoaded])
    return animatedStats || INITIAL_STATS
}
