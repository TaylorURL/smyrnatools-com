import { useMemo } from 'react'

import { Database } from '../../services/database/DatabaseService'
import { yardScoreDays } from '../../utils/dispatch/DispatchScoreUtility'
import { centralDayStart } from '../../utils/dispatch/DispatchTimerUtility'
import { offsetIso } from '../../utils/plans/PlanStatisticsDateUtility'
import useDispatchQuery from './useDispatchQuery'

/** Each plant's yard scores by day over the 30 days up to the period's end, however short the period. Empty when they
 *  cannot be read, which leaves the page its totals. */
export default function useDispatchScoreDays({ limitMinutes, plantCodes, refreshKey, window }) {
    const { end, hasHistory, isLive, recentStart } = window
    const codes = plantCodes.join(',')
    const { rows } = useDispatchQuery(
        () =>
            Database.rpc('dispatch_yard_score_days', {
                limit_minutes: limitMinutes,
                plant_codes: plantCodes,
                since: centralDayStart(recentStart).toISOString(),
                until: centralDayStart(offsetIso(end, 1)).toISOString()
            }),
        hasHistory && codes ? `${codes} ${recentStart} ${end} ${limitMinutes}` : '',
        isLive && refreshKey
    )
    return useMemo(() => yardScoreDays(rows), [rows])
}
