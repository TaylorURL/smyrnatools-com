import { useEffect, useMemo, useState } from 'react'

import { Database } from '../../services/database/DatabaseService'
import { yardScoreDays } from '../../utils/dispatch/DispatchScoreUtility'
import { dispatchDayStart } from '../../utils/dispatch/DispatchTimerUtility'
import { SCORE_PERIODS } from './useDispatchScores'

/** Each plant's yard scores by day over the last 30 days, whatever period the page shows. Empty when they cannot
 *  be read, which leaves the page its totals. Read again whenever `refreshKey` changes. */
export default function useDispatchScoreDays(plantCodes, refreshKey, limitMinutes) {
    const [data, setData] = useState([])
    const key = plantCodes.join(',')

    useEffect(() => {
        let cancelled = false
        async function load() {
            if (!key) {
                setData([])
                return
            }
            const { data: rows, error } = await Database.rpc('dispatch_yard_score_days', {
                limit_minutes: limitMinutes,
                plant_codes: key.split(','),
                since: dispatchDayStart(Date.now(), SCORE_PERIODS.month).toISOString()
            })
            if (!cancelled && !error) setData(rows || [])
        }
        load()
        return () => {
            cancelled = true
        }
    }, [key, limitMinutes, refreshKey])

    return useMemo(() => yardScoreDays(data), [data])
}
