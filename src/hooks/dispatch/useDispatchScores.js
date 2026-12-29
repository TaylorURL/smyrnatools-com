import { useMemo } from 'react'

import { Database } from '../../services/database/DatabaseService'
import { centralDayStart } from '../../utils/dispatch/DispatchTimerUtility'
import { offsetIso } from '../../utils/plans/PlanStatisticsDateUtility'
import useDispatchQuery from './useDispatchQuery'

/** Each plant's yard visits from `start` to `end`: how many there were, how many ran past `limitMinutes` on the clock,
 *  and their average, longest and total minutes past it. */
export default function useDispatchScores({ limitMinutes, plantCodes, refreshKey, window }) {
    const { end, hasHistory, isLive, start } = window
    const codes = plantCodes.join(',')
    const { failed, isLoading, isStale, rows } = useDispatchQuery(
        () =>
            Database.rpc('dispatch_yard_scores', {
                limit_minutes: limitMinutes,
                plant_codes: plantCodes,
                since: centralDayStart(start).toISOString(),
                until: centralDayStart(offsetIso(end, 1)).toISOString()
            }),
        hasHistory && codes ? `${codes} ${start} ${end} ${limitMinutes}` : '',
        isLive && refreshKey
    )
    const scores = useMemo(() => new Map(rows.map((row) => [row.plant_code, row])), [rows])
    return { failed, isLoading, isStale, scores }
}
