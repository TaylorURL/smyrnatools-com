import { useEffect, useMemo, useState } from 'react'

import { Database } from '../../services/database/DatabaseService'
import { dispatchDayStart } from '../../utils/dispatch/DispatchTimerUtility'
import { SCORE_PERIODS } from './useDispatchScores'

/** "2026-12-28" in plant time, for the start of the day `daysBack` days ago. */
function dayKey(daysBack) {
    return dispatchDayStart(Date.now(), daysBack).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' })
}

/** Each plant's operators used and needed per day over the last 30 days, and the first day of the chosen period.
 *  Nothing is asked for unless `enabled`; the database answers only the IT Access role. Read again whenever
 *  `refreshKey` changes. */
export default function useDispatchStaffing({ enabled, period, plantCodes, refreshKey }) {
    const [days, setDays] = useState([])
    const [failed, setFailed] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const key = plantCodes.join(',')

    useEffect(() => {
        let cancelled = false
        async function load() {
            if (!enabled || !key) {
                setDays([])
                setIsLoading(false)
                return
            }
            const { data, error } = await Database.rpc('dispatch_operator_staffing', {
                plant_codes: key.split(','),
                since: dayKey(SCORE_PERIODS.month)
            })
            if (cancelled) return
            setFailed(!!error)
            if (!error) setDays(data || [])
            setIsLoading(false)
        }
        load()
        return () => {
            cancelled = true
        }
    }, [enabled, key, refreshKey])

    const sinceDay = useMemo(() => dayKey(SCORE_PERIODS[period]), [period])
    return { days, failed, isLoading, sinceDay }
}
