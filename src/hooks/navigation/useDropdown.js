import { useCallback, useEffect, useRef, useState } from 'react'

import { useMenuKeyboard } from './useMenuKeyboard'

/** A menu that opens under its button. Put `containerRef` around both and spread `triggerProps` on
 *  the button; `popup` is the menu's role. Pressing outside it closes it. */
export function useDropdown(popup) {
    const [open, setOpen] = useState(false)
    const containerRef = useRef(null)
    const close = useCallback(() => setOpen(false), [])
    const focusFirst = useMenuKeyboard(containerRef, open, close)

    useEffect(() => {
        if (!open) return undefined
        const handlePointer = (e) => {
            if (!containerRef.current?.contains(e.target)) setOpen(false)
        }
        document.addEventListener('mousedown', handlePointer)
        return () => document.removeEventListener('mousedown', handlePointer)
    }, [open])

    const triggerProps = {
        'aria-expanded': open,
        'aria-haspopup': popup,
        onClick: (e) => {
            setOpen(!open)
            // A click from the keyboard has no pointer detail.
            if (!open && e.detail === 0) focusFirst()
        },
        onKeyDown: (e) => {
            if (e.key !== 'ArrowDown' || open) return
            e.preventDefault()
            setOpen(true)
            focusFirst()
        }
    }

    return { close, containerRef, open, triggerProps }
}
