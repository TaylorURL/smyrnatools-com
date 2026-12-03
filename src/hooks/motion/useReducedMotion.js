import { useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

/** Whether the OS is currently asking for reduced motion, read outside React. */
function prefersReducedMotion() {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return window.matchMedia(QUERY).matches
}

/** The system's reduced-motion setting, for animations run from JavaScript (CSS ones use
 *  `motion-reduce:`). */
export function useReducedMotion() {
    const [reduced, setReduced] = useState(prefersReducedMotion)
    useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
        const mql = window.matchMedia(QUERY)
        const handleChange = (event) => setReduced(event.matches)
        setReduced(mql.matches)
        // Safari below 14 exposes only the deprecated listener pair.
        if (typeof mql.addEventListener === 'function') {
            mql.addEventListener('change', handleChange)
            return () => mql.removeEventListener('change', handleChange)
        }
        mql.addListener(handleChange)
        return () => mql.removeListener(handleChange)
    }, [])
    return reduced
}

export default useReducedMotion
