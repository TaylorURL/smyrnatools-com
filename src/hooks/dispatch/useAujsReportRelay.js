import { useEffect } from 'react'

import APIUtility from '../../utils/network/APIUtility'

const REQUEST_TYPE = 'smyrna-aujs-report-request'
const ANSWER_TYPE = 'smyrna-aujs-report-answer'
const EXTENSION_VIA = 'dispatch-feed-extension'
const SAVE_TIMEOUT_MS = 60_000

/** Passes the extension's daily AUJS reports from the dispatch desk to `aujs-report-service` under this
 *  tab's session: which day to read next, and then that day's rows. Nothing is kept in the page. */
export default function useAujsReportRelay(userId) {
    useEffect(() => {
        if (!userId) return undefined
        async function onMessage(event) {
            if (event.source !== window || event.origin !== window.location.origin) return
            const data = event.data
            if (data?.type !== REQUEST_TYPE || data.via !== EXTENSION_VIA) return
            const isSave = data.action === 'save'
            const { res, json } = await APIUtility.post(
                '/aujs-report-service/reports',
                isSave
                    ? { action: 'save', day: data.day, problem: data.problem, reports: data.reports }
                    : { action: 'next' },
                { timeout: SAVE_TIMEOUT_MS }
            )
            const problem = res.ok ? undefined : String(json?.error || `answered ${res.status}`)
            window.postMessage(
                { day: json?.day ?? null, id: data.id, ok: !!res.ok, problem, type: ANSWER_TYPE },
                window.location.origin
            )
        }
        window.addEventListener('message', onMessage)
        return () => window.removeEventListener('message', onMessage)
    }, [userId])
}
