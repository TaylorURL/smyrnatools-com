import { useEffect } from 'react'

import APIUtility from '../../utils/network/APIUtility'

const SAMSARA_ORIGIN = 'https://cloud.samsara.com'
const SNAPSHOT_TYPE = 'smyrna-dispatch-snapshot'
const ACK_TYPE = 'smyrna-dispatch-ack'

/** Passes yard snapshots from the Samsara bridge on the dispatch desk to `dispatch-service` under
 *  this tab's session, and answers each one so the bridge knows a signed-in tab is listening and
 *  which mixers to keep sending wherever they are.
 *  Messages from any other origin are ignored. */
export default function useDispatchRelay(userId) {
    useEffect(() => {
        if (!userId) return undefined
        let inFlight = false
        async function onMessage(event) {
            if (event.origin !== SAMSARA_ORIGIN || event.data?.type !== SNAPSHOT_TYPE) return
            const reply = (ok, watch) => event.source?.postMessage({ ok, type: ACK_TYPE, watch }, SAMSARA_ORIGIN)
            if (inFlight) return reply(true)
            inFlight = true
            try {
                const payload = event.data.status
                    ? { detail: String(event.data.detail || ''), status: String(event.data.status) }
                    : { vehicles: Array.isArray(event.data.vehicles) ? event.data.vehicles : [] }
                const { res, json } = await APIUtility.post('/dispatch-service/feed', payload)
                reply(!!res?.ok, Array.isArray(json?.watch) ? json.watch : undefined)
            } catch {
                reply(false)
            } finally {
                inFlight = false
            }
        }
        window.addEventListener('message', onMessage)
        return () => window.removeEventListener('message', onMessage)
    }, [userId])
}
