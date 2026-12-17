import { useEffect, useState } from 'react'

import { Database } from '../../services/database/DatabaseService'
import { dispatchDayStart } from '../../utils/dispatch/DispatchTimerUtility'

/** Days before today each scoring period reaches back. */
export const SCORE_PERIODS = { month: 29, today: 0, week: 6 }

const REFRESH_MS = 60 * 1000

/** Each plant's yard stays over the period: how many there were, how many ran past 20 minutes on
 *  the clock, and their average, longest and total minutes past 20. Refreshed every minute. */
export default function useDispatchScores(plantCodes, period) {
    const [scores, setScores] = useState(() => new Map())
    const [isLoading, setIsLoading] = useState(true)
    const key = plantCodes.join(',')

    useEffect(() => {
        let cancelled = false
        const codes = key ? key.split(',') : []
        async function load() {
            if (!codes.length) {
                setScores(new Map())
                setIsLoading(false)
                return
            }
            const { data, error } = await Database.rpc('dispatch_yard_scores', {
                plant_codes: codes,
                since: dispatchDayStart(Date.now(), SCORE_PERIODS[period]).toISOString()
            })
            if (cancelled) return
            if (!error) setScores(new Map((data || []).map((row) => [row.plant_code, row])))
            setIsLoading(false)
        }
        setIsLoading(true)
        load()
        const timer = setInterval(load, REFRESH_MS)
        return () => {
            cancelled = true
            clearInterval(timer)
        }
    }, [key, period])

    return { isLoading, scores }
}
