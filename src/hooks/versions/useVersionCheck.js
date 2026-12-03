import { useCallback, useEffect, useRef, useState } from 'react'

import { fetchRelease } from '../../utils/network/NetworkUtility'

const VERSION_POLL_INTERVAL = 60 * 1000 // 1 minute
async function fetchDeployedVersion() {
    const { ok, version } = await fetchRelease()
    if (!ok) throw new Error('Failed to fetch version')
    return version || null
}
/** Checks `/release.json` every minute and flags a newer build than the first one seen. Dismissing
 *  lasts until the next version.
 * @returns {{ hasUpdate: boolean, dismiss: () => void }}
 */
export function useVersionCheck() {
    const [hasUpdate, setHasUpdate] = useState(false)
    const loadedVersionRef = useRef(null)
    const latestVersionRef = useRef(null)
    const dismissedVersionRef = useRef(null)
    const check = useCallback(async () => {
        try {
            const version = await fetchDeployedVersion()
            if (loadedVersionRef.current === null) {
                loadedVersionRef.current = version
            } else if (version && version !== loadedVersionRef.current) {
                latestVersionRef.current = version
                if (version !== dismissedVersionRef.current) {
                    setHasUpdate(true)
                }
            }
        } catch {
            // Ignore fetch failures; the next poll retries.
        }
    }, [])
    useEffect(() => {
        check()
        const interval = setInterval(check, VERSION_POLL_INTERVAL)
        return () => clearInterval(interval)
    }, [check])
    const dismiss = useCallback(() => {
        dismissedVersionRef.current = latestVersionRef.current
        setHasUpdate(false)
    }, [])
    return { dismiss, hasUpdate }
}
