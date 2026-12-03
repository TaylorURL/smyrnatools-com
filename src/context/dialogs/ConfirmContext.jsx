import React, { createContext, useCallback, useContext, useRef, useState } from 'react'

import ConfirmDialog from '../../components/dialogs/ConfirmDialog'

const ConfirmContext = createContext(null)

/** A themed stand-in for `window.confirm()`: `useConfirm()` returns a function that resolves true
 *  or false. One dialog at a time; a second call leaves the first promise unresolved. */
export function ConfirmProvider({ children }) {
    const [dialog, setDialog] = useState(null)
    const resolverRef = useRef(null)

    const confirm = useCallback((options = {}) => {
        return new Promise((resolve) => {
            resolverRef.current = resolve
            setDialog({
                cancelLabel: options.cancelLabel || 'Cancel',
                confirmLabel: options.confirmLabel || 'Confirm',
                message: options.message,
                title: options.title || 'Are you sure?',
                variant: options.variant || 'danger'
            })
        })
    }, [])

    const handleConfirm = useCallback(() => {
        const resolve = resolverRef.current
        resolverRef.current = null
        setDialog(null)
        if (resolve) resolve(true)
    }, [])

    const handleCancel = useCallback(() => {
        const resolve = resolverRef.current
        resolverRef.current = null
        setDialog(null)
        if (resolve) resolve(false)
    }, [])

    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            <ConfirmDialog
                isOpen={!!dialog}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
                title={dialog?.title}
                message={dialog?.message}
                confirmLabel={dialog?.confirmLabel}
                cancelLabel={dialog?.cancelLabel}
                variant={dialog?.variant}
            />
        </ConfirmContext.Provider>
    )
}

/** Returns `confirm(options)` from the nearest `ConfirmProvider`, and throws if there is none. */
export function useConfirm() {
    const ctx = useContext(ConfirmContext)
    if (!ctx) {
        throw new Error('useConfirm must be used inside <ConfirmProvider>')
    }
    return ctx
}
