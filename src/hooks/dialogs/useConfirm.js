import { useContext } from 'react'

import { ConfirmContext } from '../../context/dialogs/ConfirmContext'

/** Returns `confirm(options)` from the nearest `ConfirmProvider`, and throws if there is none. */
export function useConfirm() {
    const ctx = useContext(ConfirmContext)
    if (!ctx) {
        throw new Error('useConfirm must be used inside <ConfirmProvider>')
    }
    return ctx
}
