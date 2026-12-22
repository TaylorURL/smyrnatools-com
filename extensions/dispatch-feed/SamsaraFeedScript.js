// Runs in Samsara tabs. In the one tab the feed opened, every 20 seconds at every hour, it reads
// every vehicle's location and engine state from the GraphQL endpoint the map itself uses, under
// whoever is signed in there, keeps the trucks sitting in a Texas plant yard plus the mixers
// dispatch-service asks to watch wherever they are, and hands them to the background worker.

;(() => {
    const GRAPHQL_URL = 'https://us10-ws.cloud.samsara.com/r/graphql?q=DispatchYard'
    const INTERVAL_MS = 20000
    const YARD_PATTERN = /^RMX_TX_/
    const QUERY =
        'query DispatchYard($orgId: int64!, $first: int64, $after: string, $assetTypes: [AssetTypeEnum!]) {' +
        ' organization(id: $orgId) { devicesConnection(first: $first, after: $after, assetTypes: $assetTypes) {' +
        ' pageInfo { hasNextPage endCursor }' +
        ' edges { node { id name isMoving engineState location { time latitude longitude formatted address { name } } } } } } }'

    const orgMatch = location.pathname.match(/\/o\/(\d+)/)
    const orgId = orgMatch ? Number(orgMatch[1]) : 10007924
    let watch = new Set()
    let busy = false

    function signedOut() {
        return Object.assign(new Error('Samsara is signed out'), { signedOut: true })
    }

    async function readVehicles() {
        const csrf = await fetch(`${location.origin}/r/auth/csrf`, { credentials: 'include' })
        if (!csrf.ok) throw signedOut()
        const token = (await csrf.json()).csrf_token
        if (!token) throw signedOut()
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
            const connection = json?.output?.organization?.devicesConnection
            if (!connection) throw new Error('Samsara returned no vehicles')
            for (const edge of connection.edges) {
                const node = edge.node
                const loc = Array.isArray(node.location) ? node.location[0] : node.location
                const placeName = loc?.address?.name || ''
                if (!YARD_PATTERN.test(placeName) && !watch.has(String(node.id))) continue
                vehicles.push({
                    address: loc?.formatted || '',
                    engineState: String(node.engineState || ''),
                    id: String(node.id),
                    isMoving: !!node.isMoving,
                    latitude: loc?.latitude ?? null,
                    longitude: loc?.longitude ?? null,
                    locationTime: loc?.time ? Number(loc.time) : null,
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
        if (busy) return
        busy = true
        try {
            const answer = await chrome.runtime.sendMessage({ type: 'dispatch-feed-should-read' })
            if (!answer?.read) return
            let message
            try {
                message = { type: 'dispatch-feed-snapshot', vehicles: await readVehicles() }
            } catch (error) {
                message = {
                    detail: error.message,
                    status: error.signedOut ? 'signed_out' : 'error',
                    type: 'dispatch-feed-snapshot'
                }
            }
            const ack = await chrome.runtime.sendMessage(message)
            if (Array.isArray(ack?.watch)) watch = new Set(ack.watch.map(String))
        } catch {
            // The extension was reloaded or the worker is restarting; the next tick tries again.
        } finally {
            busy = false
        }
    }

    // A worker's timer keeps its pace in a background tab, where the page's own timers are slowed.
    try {
        const source = `setInterval(() => postMessage(0), ${INTERVAL_MS})`
        const worker = new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
        worker.onmessage = tick
    } catch {
        setInterval(tick, INTERVAL_MS)
    }
    tick()
})()
