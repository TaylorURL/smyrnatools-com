import { useEffect, useRef, useState } from 'react'

import { AI_TYPEWRITER_CHARS_PER_TICK, AI_TYPEWRITER_TICK_MS } from '../../constants/histories/HistoryConstants'

/** Types out an AI summary a few characters at a time and says when it's done. Only a new
 *  `aiSummary` restarts it. */
export default function useHistoryAITypewriter(aiSummary) {
    const [displayText, setDisplayText] = useState('')
    const [isTypingComplete, setIsTypingComplete] = useState(false)
    const previousSummaryRef = useRef(null)

    useEffect(() => {
        if (!aiSummary) {
            previousSummaryRef.current = null
            setDisplayText('')
            setIsTypingComplete(false)
            return
        }
        if (aiSummary === previousSummaryRef.current) return
        previousSummaryRef.current = aiSummary
        setDisplayText('')
        setIsTypingComplete(false)
        let currentIndex = 0
        const interval = setInterval(() => {
            if (currentIndex < aiSummary.length) {
                currentIndex = Math.min(currentIndex + AI_TYPEWRITER_CHARS_PER_TICK, aiSummary.length)
                setDisplayText(aiSummary.slice(0, currentIndex))
            } else {
                clearInterval(interval)
                setIsTypingComplete(true)
            }
        }, AI_TYPEWRITER_TICK_MS)
        return () => clearInterval(interval)
    }, [aiSummary])

    return { displayText, isTypingComplete }
}
