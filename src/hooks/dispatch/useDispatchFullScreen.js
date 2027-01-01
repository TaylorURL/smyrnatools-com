import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/** The board is never laid out narrower than this, so its columns keep their room before it is scaled. */
const MIN_WIDTH = 1200
/** Far wider than any board needs, so the search below always ends. */
const MAX_WIDTH = 12000

/** Lays `content` out at the narrowest width whose height, scaled with it, still fits `box`, then scales it to
 *  the box's width. Narrower means larger on screen, so this is the largest size that shows all of it. */
function fitInside(box, content) {
    const { clientHeight, clientWidth } = box
    if (!clientHeight || !clientWidth) return
    const fits = (width) => {
        content.style.width = `${width}px`
        return content.offsetHeight <= (clientHeight * width) / clientWidth
    }
    let width = MIN_WIDTH
    if (!fits(width)) {
        let tooNarrow = width
        width *= 1.25
        while (!fits(width) && width < MAX_WIDTH) {
            tooNarrow = width
            width *= 1.25
        }
        while (width - tooNarrow > 4) {
            const middle = Math.round((width + tooNarrow) / 2)
            if (fits(middle)) width = middle
            else tooNarrow = middle
        }
        content.style.width = `${width}px`
    }
    content.style.transform = `scale(${clientWidth / width})`
}

/** `boxRef` goes on the element that covers the screen and `contentRef` on what is scaled to fit inside it. A
 *  browser that has no full screen, or refuses it, still gets the board over the whole window. */
export default function useDispatchFullScreen() {
    const [isFull, setIsFull] = useState(false)
    const boxRef = useRef(null)
    const contentRef = useRef(null)

    const enter = useCallback(() => {
        setIsFull(true)
        // The whole document goes full screen, not the board, so dialogs and notices still show over it.
        document.documentElement.requestFullscreen?.()?.catch(() => {})
    }, [])
    const exit = useCallback(() => setIsFull(false), [])

    useEffect(() => {
        if (!isFull) return undefined
        const onChange = () => {
            if (!document.fullscreenElement) setIsFull(false)
        }
        const onKey = (event) => {
            if (event.key === 'Escape') setIsFull(false)
        }
        document.addEventListener('fullscreenchange', onChange)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('fullscreenchange', onChange)
            document.removeEventListener('keydown', onKey)
            if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
        }
    }, [isFull])

    useLayoutEffect(() => {
        const box = boxRef.current
        const content = contentRef.current
        // A view that fills the screen by itself leaves `contentRef` off, and nothing is scaled.
        if (!isFull || !content) return undefined
        let frame = 0
        const fit = () => fitInside(box, content)
        fit()
        const observer = new ResizeObserver(() => {
            cancelAnimationFrame(frame)
            frame = requestAnimationFrame(fit)
        })
        observer.observe(box)
        observer.observe(content)
        return () => {
            cancelAnimationFrame(frame)
            observer.disconnect()
            content.style.width = ''
            content.style.transform = ''
        }
    }, [isFull])

    return { boxRef, contentRef, enter, exit, isFull }
}
