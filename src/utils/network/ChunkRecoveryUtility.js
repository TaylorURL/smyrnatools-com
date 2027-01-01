import { lazy } from 'react'

/** When a tab open across a deploy asks for a file the deploy removed, retrying can't work, so the
 *  page reloads through the shell's `__recoverStaleShell`, which limits how often it reloads. */

/** Asks the shell to reload the page. False means it declined and the caller decides. */
export function recoverStaleDocument() {
    const recover = typeof window !== 'undefined' && window.__recoverStaleShell
    if (typeof recover !== 'function') return false
    try {
        return recover() === true
    } catch {
        return false
    }
}

/** A promise that never ends, used while reloading so no error screen flashes before the new page. */
const untilTheDocumentIsReplaced = () => new Promise(() => {})

/** Runs a dynamic import; if the file is gone, reloads the page and never settles. If the shell won't reload, the
 *  error is passed on for the caller to handle. */
export function importChunk(importer) {
    return importer().catch((error) => {
        if (recoverStaleDocument()) return untilTheDocumentIsReplaced()
        throw error
    })
}

/** `React.lazy` over `importChunk`, for every component the app code-splits. */
export function lazyWithRecovery(importer) {
    return lazy(() => importChunk(importer))
}
