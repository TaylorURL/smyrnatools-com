import { useCallback, useEffect, useRef } from 'react'

/** A stable `onClose` for a Dialog (so re-renders don't steal focus) that ignores Escape while
 *  another dialog is on top. Put `anchorRef` on any element in the dialog body. */
export default function useDialogClose(onClose) {
    const anchorRef = useRef(null)
    const onCloseRef = useRef(onClose)
    useEffect(() => {
        onCloseRef.current = onClose
    })
    const handleClose = useCallback(() => {
        const panel = anchorRef.current?.closest('[aria-modal="true"]')
        const focusedModal = document.activeElement?.closest?.('[aria-modal="true"]')
        if (panel && focusedModal && focusedModal !== panel) return
        onCloseRef.current?.()
    }, [])
    return { anchorRef, handleClose }
}
