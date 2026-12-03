import { useEffect } from 'react'

/**
 * Warns the browser before unloading when there are pending unsaved changes.
 */
export function useBeforeUnloadGuard(hasUnsavedChanges) {
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (hasUnsavedChanges) {
                e.preventDefault()
                e.returnValue = ''
            }
        }
        window.addEventListener('beforeunload', handleBeforeUnload)
        return () => window.removeEventListener('beforeunload', handleBeforeUnload)
    }, [hasUnsavedChanges])
}
