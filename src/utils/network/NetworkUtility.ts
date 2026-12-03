/** Online checks and the live version, both from this site's `/release.json`, since another site
 *  could be up while this one is down. Callers at the same moment share one request. */
interface ReleaseProbe {
    /** Whether the origin answered with a successful response. */
    ok: boolean
    /** The version the file named, or '' when it named none. */
    version: string
}
const isMobileDevice = (): boolean => {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
}
// Mobile radios routinely take several seconds to hand a request off, so they
// get a wider window before a slow response counts as unreachable.
const PING_TIMEOUT = isMobileDevice() ? 15000 : 5000
let inFlightRelease: Promise<ReleaseProbe> | null = null
/** Reads `/release.json` with no caching, one request shared by callers. Never throws; check `ok`. */
const fetchRelease = (): Promise<ReleaseProbe> => {
    if (inFlightRelease) return inFlightRelease
    const controller = new AbortController()
    // Aborting with an explicit reason keeps a timed-out probe
    // distinguishable from a connection the browser dropped on its own.
    const timeoutId = setTimeout(
        () => controller.abort(new DOMException('Connectivity probe timed out', 'TimeoutError')),
        PING_TIMEOUT
    )
    const request = fetch(`/release.json?cb=${Date.now()}`, {
        cache: 'no-store',
        method: 'GET',
        signal: controller.signal
    })
        .then(async (res): Promise<ReleaseProbe> => {
            if (!res?.ok) return { ok: false, version: '' }
            try {
                const body = await res.json()
                return { ok: true, version: typeof body?.version === 'string' ? body.version : '' }
            } catch {
                return { ok: true, version: '' }
            }
        })
        .catch((): ReleaseProbe => ({ ok: false, version: '' }))
        .finally(() => {
            clearTimeout(timeoutId)
            inFlightRelease = null
        })
    inFlightRelease = request
    return request
}
const NetworkUtility = {
    async checkConnection(): Promise<boolean> {
        const { ok } = await fetchRelease()
        return ok
    },
    isMobileDevice(): boolean {
        return isMobileDevice()
    }
}
export default NetworkUtility
export { fetchRelease, NetworkUtility }
export type { ReleaseProbe }
