// When the custom domain (db.smyrnatools.com) can't be reached, requests move to the project's own
// supabase.co address until it answers again. HTTP goes through the `/supabase-direct` rewrite on
// this site, because the session cookies are on `.smyrnatools.com` and would never reach supabase.co.
// The live socket signs in with the JWT, so it connects to supabase.co directly.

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

// The decision is remembered for the browser, not just the page, so loading another page doesn't
// start by failing against a host this browser has already found unreachable. What's stored is the
// moment the custom domain is due to be tried again, so a stale one expires on its own and nothing
// has to clear it: the custom domain is still retried on the same schedule once it answers.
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

const isOnPrimary = (url) => failoverEnabled && typeof url === 'string' && url.startsWith(PRIMARY_URL)

/** `url` as it should be sent right now: on the fallback while the custom domain is down. */
const reachableUrl = (url) => {
    if (!isOnPrimary(url) || !isPrimaryDown()) return url
    return `${window.location.origin}${DIRECT_PATH}${url.slice(PRIMARY_URL.length)}`
}

/** `fetch` the page's error reporter doesn't watch. The probe below is built to fail whenever the
 *  custom domain can't be reached: that failure is the answer it asked for, it is handled here, and
 *  the request it stands in for is served on the fallback. Reported as a network error it becomes
 *  the one thing a visitor served perfectly still files a fault about, and nothing can take it back
 *  - the reporter withdraws a held failure only when that same address answers, and this address is
 *  asked for by nothing else while traffic is on the fallback. Plain `fetch` where no reporter is on
 *  the page. A real request to the custom domain still reports when it fails; only the test does not. */
const unwatchedFetch = (input, init) => {
    const raw = typeof window !== 'undefined' ? window.__reporter?.unwatchedFetch : null
    return typeof raw === 'function' ? raw(input, init) : fetch(input, init)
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

/** `fetch` that moves to the fallback when the custom domain can't be reached and sends the request
 *  once more there. A request is resent only when the custom domain is shown to be down, so one that
 *  reached the server is never sent twice. `Request` objects pass straight through: Supabase's
 *  clients and APIUtility only send string URLs. */
const failoverFetch = async (input, init) => {
    const url = input instanceof URL ? input.href : input
    if (!isOnPrimary(url)) return fetch(input, init)
    if (isPrimaryDown()) return fetch(reachableUrl(url), init)
    let response
    try {
        response = await fetch(url, init)
    } catch (error) {
        if (error?.name === 'AbortError' || !(await reportPrimaryFailure())) throw error
        return fetch(reachableUrl(url), init)
    }
    if (!EDGE_FAILURE_STATUSES.has(response.status)) return response
    markPrimaryDown()
    return fetch(reachableUrl(url), init)
}

/** WebSocket for the live channel that connects to supabase.co while the custom domain is down. The
 *  realtime client builds a new one on every reconnect, so a failed connection to the custom domain
 *  flips the next attempt. */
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
