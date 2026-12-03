import { useMemo, useState } from 'react'

import { buildRange, PLAN_STATS_PERIODS } from '../../utils/plans/PlanStatisticsUtility'
import { getTodayDate } from '../../utils/plans/PlanUtility'

/** Periods for the asset and people statistics: `PLAN_STATS_PERIODS` plus `allTime`. */
export const STATISTICS_PERIODS = [{ id: 'allTime', label: 'All-time', span: null }, ...PLAN_STATS_PERIODS]

/** The chosen period for a statistics page. `range.current` has ISO start and end dates from
 *  `buildRange`, or nulls for `allTime`. */
export default function useStatisticsPeriod(defaultPeriod = 'allTime') {
    const today = getTodayDate()
    const [period, setPeriod] = useState(defaultPeriod)
    const [anchor, setAnchor] = useState(today)
    const [customStart, setCustomStart] = useState(today)
    const [customEnd, setCustomEnd] = useState(today)

    const range = useMemo(() => {
        if (period === 'allTime') {
            return { current: { end: null, start: null }, previous: null, span: null }
        }
        return buildRange(period, anchor, 'none', customStart, customEnd)
    }, [anchor, customEnd, customStart, period])

    return {
        anchor,
        customEnd,
        customStart,
        period,
        range,
        setAnchor,
        setCustomEnd,
        setCustomStart,
        setPeriod
    }
}
