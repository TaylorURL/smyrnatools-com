import { useLayoutEffect } from 'react'

/** Sets `--top-section-height` on the page to the TopSection's height, kept current, so sticky
 *  elements below can sit under it. */
export function useTopSectionHeight(forwardedRef) {
    useLayoutEffect(() => {
        if (!forwardedRef?.current) return
        const element = forwardedRef.current
        const updateHeight = () => {
            document.documentElement.style.setProperty('--top-section-height', `${element.offsetHeight}px`)
        }
        updateHeight()
        const resizeObserver = new ResizeObserver(updateHeight)
        resizeObserver.observe(element)
        return () => resizeObserver.disconnect()
    }, [forwardedRef])
}
