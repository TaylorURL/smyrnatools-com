import { useEffect, useRef, useState } from 'react'

/** Hides the analysis panel after scrolling down one screen and shows it on the way up, on the
 *  timeline tab only. Attach `scrollContainerRef` to the scrolling element. */
export default function useHistoryAnalysisScrollCollapse(activeTab) {
    const scrollContainerRef = useRef(null)
    const [analysisVisible, setAnalysisVisible] = useState(true)

    useEffect(() => {
        if (activeTab !== 'timeline') return
        const container = scrollContainerRef.current
        if (!container) return
        const threshold = container.clientHeight
        const onScroll = () => {
            setAnalysisVisible(container.scrollTop < threshold)
        }
        container.addEventListener('scroll', onScroll, { passive: true })
        onScroll()
        return () => container.removeEventListener('scroll', onScroll)
    }, [activeTab])

    return { analysisVisible, scrollContainerRef }
}
