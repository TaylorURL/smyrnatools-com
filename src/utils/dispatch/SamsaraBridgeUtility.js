// The Samsara bridge runs as a bookmark in the dispatch desk's Chrome, on the Samsara map. Every 20
// seconds during plant hours it reads every vehicle's location and engine state from the GraphQL
// endpoint the map itself uses, keeps the ones sitting in a Texas plant yard plus the mixers
// dispatch-service asks to watch wherever they are, and hands them by
// postMessage to a signed-in Smyrna Tools tab, which posts them to dispatch-service. It holds no
// secret. `bridge` must stay self-contained: it is turned into source text for the bookmark.

/* eslint-disable no-restricted-globals */
function bridge() {
    const RELAY_ORIGIN = 'https://www.smyrnatools.com'
    const RELAY_URL = 'https://www.smyrnatools.com/?view=dispatch'
    const RELAY_NAME = 'smyrna-dispatch-relay'
    const GRAPHQL_URL = 'https://us10-ws.cloud.samsara.com/r/graphql?q=DispatchYard'
    const INTERVAL_MS = 20000
    const ACK_FRESH_MS = 60000
    const YARD_PATTERN = /^RMX_TX_/
    const QUERY =
        'query DispatchYard($orgId: int64!, $first: int64, $after: string, $assetTypes: [AssetTypeEnum!]) {' +
        ' organization(id: $orgId) { devicesConnection(first: $first, after: $after, assetTypes: $assetTypes) {' +
        ' pageInfo { hasNextPage endCursor }' +
        ' edges { node { id name isMoving engineState location { time formatted address { name } } } } } } }'

    if (window.__smyrnaDispatch) window.__smyrnaDispatch.stop()
    const orgMatch = location.pathname.match(/\/o\/(\d+)/)
    const orgId = orgMatch ? Number(orgMatch[1]) : 10007924
    let relay = null
    let lastAck = 0
    let watch = new Set()
    let busy = false

    const button = document.createElement('button')
    button.type = 'button'
    button.style.cssText =
        'position:fixed;right:16px;bottom:16px;z-index:2147483647;padding:8px 12px;border-radius:4px;' +
        'border:1px solid #c7c7c7;background:#fff;color:#111;font:500 13px system-ui,sans-serif;cursor:pointer;' +
        'box-shadow:0 2px 8px rgba(0,0,0,.15)'
    button.onclick = () => {
        relay = window.open(RELAY_URL, RELAY_NAME)
        render()
        tick()
    }
    document.body.appendChild(button)

    function render() {
        if (!relay || relay.closed) {
            button.textContent = 'Connect dispatch feed'
            button.style.display = ''
            return
        }
        const live = Date.now() - lastAck < ACK_FRESH_MS
        button.textContent = live ? 'Dispatch feed on' : 'Dispatch feed: sign in to Smyrna Tools in the other tab'
    }

    function isOperatingHours(date) {
        const parts = new Intl.DateTimeFormat('en-US', {
            hour: '2-digit',
            hourCycle: 'h23',
            minute: '2-digit',
            timeZone: 'America/Chicago',
            weekday: 'short'
        }).formatToParts(date)
        const get = (type) => parts.find((p) => p.type === type).value
        const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
        const minutes = Number(get('hour')) * 60 + Number(get('minute'))
        if (weekday >= 1 && weekday <= 5) return minutes >= 420 && minutes < 1020
        if (weekday === 6) return minutes >= 420 && minutes < 720
        return false
    }

    function signedOut() {
        return Object.assign(new Error('Samsara is signed out'), { signedOut: true })
    }

    async function readVehicles() {
        const csrf = await fetch('/r/auth/csrf', { credentials: 'include' })
        if (!csrf.ok) throw signedOut()
        const token = (await csrf.json()).csrf_token
        const vehicles = []
        let after = ''
        for (let page = 0; page < 20; page++) {
            const res = await fetch(GRAPHQL_URL, {
                body: JSON.stringify({
                    query: QUERY,
                    variables: { after, assetTypes: ['Vehicle'], first: 500, orgId }
                }),
                credentials: 'include',
                headers: { 'Content-Type': 'application/json', 'X-Csrf-Token': token },
                method: 'POST'
            })
            if (res.status === 401 || res.status === 403) throw signedOut()
            const json = await res.json()
            const connection =
                json && json.output && json.output.organization && json.output.organization.devicesConnection
            if (!connection) throw new Error('Samsara returned no vehicles')
            for (const edge of connection.edges) {
                const node = edge.node
                const loc = Array.isArray(node.location) ? node.location[0] : node.location
                const placeName = (loc && loc.address && loc.address.name) || ''
                if (!YARD_PATTERN.test(placeName) && !watch.has(String(node.id))) continue
                vehicles.push({
                    address: (loc && loc.formatted) || '',
                    engineState: String(node.engineState || ''),
                    id: String(node.id),
                    isMoving: !!node.isMoving,
                    locationTime: loc && loc.time ? Number(loc.time) : null,
                    name: node.name,
                    placeName
                })
            }
            if (!connection.pageInfo.hasNextPage) break
            after = connection.pageInfo.endCursor
        }
        return vehicles
    }

    async function tick() {
        render()
        if (busy || !relay || relay.closed || !isOperatingHours(new Date())) return
        busy = true
        try {
            const vehicles = await readVehicles()
            relay.postMessage({ type: 'smyrna-dispatch-snapshot', vehicles }, RELAY_ORIGIN)
        } catch (error) {
            relay.postMessage(
                {
                    detail: error.message,
                    status: error.signedOut ? 'signed_out' : 'error',
                    type: 'smyrna-dispatch-snapshot'
                },
                RELAY_ORIGIN
            )
        } finally {
            busy = false
        }
    }

    function onMessage(event) {
        if (event.origin !== RELAY_ORIGIN || !event.data || event.data.type !== 'smyrna-dispatch-ack') return
        if (event.data.ok) lastAck = Date.now()
        if (Array.isArray(event.data.watch)) watch = new Set(event.data.watch.map(String))
        render()
    }
    window.addEventListener('message', onMessage)

    const worker = new Worker(
        URL.createObjectURL(
            new Blob(['setInterval(() => postMessage(0), ' + INTERVAL_MS + ')'], { type: 'text/javascript' })
        )
    )
    worker.onmessage = tick
    window.__smyrnaDispatch = {
        stop() {
            worker.terminate()
            window.removeEventListener('message', onMessage)
            button.remove()
            window.__smyrnaDispatch = null
        }
    }
    render()
}

/** The bookmark URL that starts the bridge on the Samsara map. */
export function samsaraBridgeBookmark() {
    return `javascript:${encodeURIComponent(`void (${bridge.toString()})()`)}`
}
