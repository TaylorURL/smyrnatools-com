import { useCallback, useEffect } from 'react'

const ITEM_SELECTOR = '[role="menuitem"]:not([disabled]), [role="option"]:not([aria-disabled="true"])'

/** Keyboard for an open menu: Escape and Tab close it, arrows and Home/End move between items.
 *  `containerRef` wraps the button and menu; call `focusFirst` when opened by keyboard. */
export function useMenuKeyboard(containerRef, isOpen, close) {
    const items = useCallback(
        () => Array.from(containerRef.current?.querySelectorAll(ITEM_SELECTOR) ?? []),
        [containerRef]
    )

    const focusFirst = useCallback(() => {
        // The menu renders on the same commit that flips `isOpen`, so its items
        // exist by the next frame.
        requestAnimationFrame(() => {
            const list = items()
            const selected = list.find((el) => el.getAttribute('aria-selected') === 'true')
            ;(selected || list[0])?.focus()
        })
    }, [items])

    useEffect(() => {
        if (!isOpen) return undefined
        const handleKey = (e) => {
            const container = containerRef.current
            if (!container) return
            if (e.key === 'Escape') {
                e.preventDefault()
                close()
                container.querySelector('[aria-haspopup]')?.focus()
                return
            }
            if (e.key === 'Tab') {
                close()
                return
            }
            if (!container.contains(document.activeElement)) return
            const list = items()
            if (list.length === 0) return
            const index = list.indexOf(document.activeElement)
            let next = null
            if (e.key === 'ArrowDown') next = list[(index + 1) % list.length]
            else if (e.key === 'ArrowUp') next = list[(index - 1 + list.length) % list.length]
            else if (e.key === 'Home') next = list[0]
            else if (e.key === 'End') next = list[list.length - 1]
            if (next) {
                e.preventDefault()
                next.focus()
            }
        }
        document.addEventListener('keydown', handleKey)
        return () => document.removeEventListener('keydown', handleKey)
    }, [isOpen, close, containerRef, items])

    return focusFirst
}
