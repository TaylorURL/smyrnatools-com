// When db.smyrnatools.com can't be reached, requests move to supabase.co until it answers. HTTP goes through
// `/supabase-direct` because the session cookies are on `.smyrnatools.com`; the socket uses the JWT and goes direct.

const PRIMARY_URL = (import.meta.env.REACT_APP_SUPABASE_URL || '').replace(/\/+$/, '')
const ANON_KEY = import.meta.env.REACT_APP_SUPABASE_ANON_KEY || ''
const DIRECT_PATH = '/supabase-direct'

// How long requests stay on the fallback before the custom domain is tried again.
const PRIMARY_RETRY_AFTER_MS = 2 * 60_000
const PROBE_TIMEOUT_MS = 5_000

// Cloudflare answers these when it never reached Supabase, so the request is safe to send again.
const EDGE_FAILURE_STATUSES = new Set([521, 522, 523, 525, 526, 530])

/** The project ref from the anon key's payload, or null for a key with none (a local stack). */
const readProjectRef = (key) => {
    try {
        const payload = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
        return JSON.parse(atob(payload)).ref || null
    } catch {
        return null
    }
}

const projectRef = readProjectRef(ANON_KEY)
const DIRECT_URL = projectRef ? `https://${projectRef}.supabase.co` : null
const failoverEnabled = Boolean(
    PRIMARY_URL && DIRECT_URL && PRIMARY_URL !== DIRECT_URL && typeof window !== 'undefined'
)
const primarySocketBase = PRIMARY_URL.replace(/^http/, 'ws')
const directSocketBase = DIRECT_URL ? DIRECT_URL.replace(/^http/, 'ws') : null

// Stored for the browser, not the page, so the next page doesn't start by failing; the value is the moment
// the custom domain is retried, so a stale one expires on its own.
const DOWN_UNTIL_KEY = 'smyrna.database.primary-down-until'

const readStoredDownUntil = () => {
    try {
        return Number(window.localStorage.getItem(DOWN_UNTIL_KEY)) || 0
    } catch {
        return 0
    }
}

let primaryDownUntil = failoverEnabled ? readStoredDownUntil() : 0
let probeInFlight = null

const isPrimaryDown = () => Date.now() < primaryDownUntil

/** Holds traffic on the fallback for the retry window, for this page and the next one. */
const markPrimaryDown = () => {
    primaryDownUntil = Date.now() + PRIMARY_RETRY_AFTER_MS
    try {
        window.localStorage.setItem(DOWN_UNTIL_KEY, String(primaryDownUntil))
    } catch {
        // A browser that refuses storage just pays the failed attempt again on the next page.
    }
}

/** Sends traffic back to the custom domain, for this page and the next one. */
const clearPrimaryDown = () => {
    primaryDownUntil = 0
    try {
        window.localStorage.removeItem(DOWN_UNTIL_KEY)
    } catch {
        // A browser that refuses storage never kept the mark.
    }
}

const isOnPrimary = (url) => failoverEnabled && typeof url === 'string' && url.startsWith(PRIMARY_URL)

const fallbackUrl = (url) => `${window.location.origin}${DIRECT_PATH}${url.slice(PRIMARY_URL.length)}`

/** `url` as it should be sent right now: on the fallback while the custom domain is down. */
const reachableUrl = (url) => (isOnPrimary(url) && isPrimaryDown() ? fallbackUrl(url) : url)

/** `fetch` the error reporter doesn't watch, for the probe only: it fails by design when the custom domain is down,
 *  and that failure is never withdrawn on the fallback. Real requests still report. Plain `fetch` if no reporter. */
const unwatchedFetch = (input, init) => {
    const raw = typeof window !== 'undefined' ? window.__reporter?.unwatchedFetch : null
    return typeof raw === 'function' ? raw(input, init) : fetch(input, init)
}

/** Tells the error reporter a request it saw fail on one address has since been served on the other.
 *  The reporter withdraws a held failure when the same path answers, and the two addresses are
 *  different paths, so without this a request that was served is still filed as a fault. */
const markRecovered = (url) => {
    const raw = typeof window !== 'undefined' ? window.__reporter?.recovered : null
    if (typeof raw === 'function') raw(url)
}

/** `fetch` on the fallback, which withdraws the custom domain's held failure once an answer is in
 *  hand. A fallback that fails too leaves the failure held, so it still reports. Both addresses
 *  failing points at the visitor's connection, such as a laptop waking up, and says nothing about
 *  the custom domain, so the next request tries that first again. */
const fallbackFetch = async (url, init) => {
    try {
        const response = await fetch(fallbackUrl(url), init)
        markRecovered(url)
        return response
    } catch (error) {
        if (error?.name !== 'AbortError') clearPrimaryDown()
        throw error
    }
}

/** Asks the custom domain for any answer at all. `no-cors` keeps a CORS refusal from passing for an
 *  outage: only a failed connection (DNS, TLS, refused) counts as down. */
const probePrimary = () => {
    if (!probeInFlight) {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS)
        probeInFlight = unwatchedFetch(`${PRIMARY_URL}/auth/v1/health`, {
            cache: 'no-store',
            mode: 'no-cors',
            signal: controller.signal
        })
            .then(() => true)
            .catch(() => false)
            .finally(() => {
                clearTimeout(timer)
                probeInFlight = null
            })
    }
    return probeInFlight
}

/** Moves traffic to the fallback when the custom domain doesn't answer. Returns whether it did. An
 *  offline browser proves nothing about the server, so it never counts. */
const reportPrimaryFailure = async () => {
    if (!failoverEnabled) return false
    if (isPrimaryDown()) return true
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false
    if (await probePrimary()) return false
    markPrimaryDown()
    // An expected condition this service is built to survive: the request is served, so it belongs
    // in the console as a note about where traffic is going, not as a fault with the site.
    console.info(`${PRIMARY_URL} is unreachable; using ${DIRECT_URL} until it answers again.`)
    return true
}

/** `fetch` that resends once on the fallback only when the custom domain is shown down, so a request that
 *  reached the server is never sent twice. `Request` objects pass through: Supabase and APIUtility send strings. */
const failoverFetch = async (input, init) => {
    const url = input instanceof URL ? input.href : input
    if (!isOnPrimary(url)) return fetch(input, init)
    if (isPrimaryDown()) return fallbackFetch(url, init)
    let response
    try {
        response = await fetch(url, init)
    } catch (error) {
        if (error?.name === 'AbortError' || !(await reportPrimaryFailure())) throw error
        return fallbackFetch(url, init)
    }
    if (!EDGE_FAILURE_STATUSES.has(response.status)) {
        markRecovered(fallbackUrl(url))
        return response
    }
    markPrimaryDown()
    return fallbackFetch(url, init)
}

/** WebSocket for the live channel that uses supabase.co while the custom domain is down; the realtime client
 *  builds a new one on every reconnect, so a failed connection flips the next attempt. */
const FailoverWebSocket =
    typeof WebSocket === 'undefined'
        ? undefined
        : class FailoverWebSocket extends WebSocket {
              constructor(url, protocols) {
                  const target = String(url)
                  const onPrimary = failoverEnabled && target.startsWith(primarySocketBase)
                  super(
                      onPrimary && isPrimaryDown() ? directSocketBase + target.slice(primarySocketBase.length) : target,
                      protocols
                  )
                  if (onPrimary && !isPrimaryDown()) {
                      this.addEventListener('error', () => {
                          reportPrimaryFailure()
                      })
                  }
              }
          }

export { failoverFetch, FailoverWebSocket, reachableUrl, reportPrimaryFailure }
