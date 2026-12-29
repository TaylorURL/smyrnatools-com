import { useEffect } from 'react'

import APIUtility from '../../utils/network/APIUtility'

const SNAPSHOT_TYPE = 'smyrna-dispatch-snapshot'
const ACK_TYPE = 'smyrna-dispatch-ack'
const EXTENSION_VIA = 'dispatch-feed-extension'

/** Passes Samsara yard snapshots and AUJS load schedules from the Dispatch Feed extension on the
 *  dispatch desk to `dispatch-service`
 *  under this tab's session, and answers each one so the extension knows a signed-in tab is
 *  listening and which mixers to keep sending wherever they are. Only messages the extension posts
 *  into this window are taken. */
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
                const { res, json } = await APIUtility.post('/dispatch-service/feed', payload)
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
