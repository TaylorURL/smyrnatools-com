import { useLayoutEffect, useState } from 'react'

/** Room left under a box that ends with the window, and the least height it gets. */
const BOTTOM_GAP = 24
const MIN_HEIGHT = 320

/** The height a box needs to end with the window, measured again when the page or the toolbar above
 *  the box changes size. */
export function useRoomBelow(boxRef) {
    const [height, setHeight] = useState(null)
    useLayoutEffect(() => {
        const box = boxRef.current
        let page = box.parentElement
        while (page !== document.documentElement && !/auto|scroll/.test(getComputedStyle(page).overflowY)) {
            page = page.parentElement
        }
        const measure = () => {
            const top = box.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop
            setHeight(Math.max(MIN_HEIGHT, Math.floor(page.clientHeight - top - BOTTOM_GAP)))
        }
        const observer = new ResizeObserver(measure)
        const toolbar = page.querySelector('[data-section="top"]')
        ;[page, toolbar].forEach((element) => element && observer.observe(element))
        return () => observer.disconnect()
    }, [boxRef])
    return height
}
