import { useEffect } from 'react'

import APIService from '../../services/network/APIService'

const SNAPSHOT_TYPE = 'smyrna-dispatch-snapshot'
const ACK_TYPE = 'smyrna-dispatch-ack'
const EXTENSION_VIA = 'dispatch-feed-extension'

/** Passes yard snapshots and load schedules from the browser extension to `dispatch-service` and answers each, so
 *  it knows a signed-in tab is listening. Only messages the extension posts into this window are taken. */
export default function useDispatchRelay(userId) {
    useEffect(() => {
        if (!userId) return undefined
        const inFlight = { aujs: false, samsara: false }
        async function onMessage(event) {
            if (event.source !== window || event.origin !== window.location.origin) return
            const data = event.data
            if (data?.type !== SNAPSHOT_TYPE || data.via !== EXTENSION_VIA) return
            const reply = (ok, watch) =>
                window.postMessage({ id: data.id, ok, type: ACK_TYPE, watch }, window.location.origin)
            const source = data.source === 'aujs' ? 'aujs' : 'samsara'
            if (inFlight[source]) return reply(true)
            inFlight[source] = true
            try {
                const aujs = source === 'aujs'
                const payload = data.status
                    ? { detail: String(data.detail || ''), status: String(data.status) }
                    : aujs
                      ? { loads: Array.isArray(data.loads) ? data.loads : [] }
                      : { vehicles: Array.isArray(data.vehicles) ? data.vehicles : [] }
                if (aujs) payload.source = 'aujs'
                if (aujs && !data.status && data.loaded && typeof data.loaded === 'object') payload.loaded = data.loaded
                if (aujs && !data.status && Array.isArray(data.loadedGuessed))
                    payload.loadedGuessed = data.loadedGuessed
                if (aujs && !data.status && Array.isArray(data.orders)) payload.orders = data.orders
                if (aujs && !data.status && Array.isArray(data.tickets)) payload.tickets = data.tickets
                const { res, json } = await APIService.post('/dispatch-service/feed', payload)
                reply(!!res?.ok, Array.isArray(json?.watch) ? json.watch : undefined)
            } catch {
                reply(false)
            } finally {
                inFlight[source] = false
            }
        }
        window.addEventListener('message', onMessage)
        return () => window.removeEventListener('message', onMessage)
    }, [userId])
}
