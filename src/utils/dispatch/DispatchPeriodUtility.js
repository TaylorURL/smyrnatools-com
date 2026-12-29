import { offsetIso } from '../plans/PlanStatisticsDateUtility'

/** The first day each kind of figure was kept. Nothing before it can be shown, which is not the same as zero. */
export const YARD_HISTORY_START = '2026-10-01'
export const STAFFING_HISTORY_START = '2026-11-30'

/** The figures by day cover this many days, up to the end of the chosen period. */
const RECENT_DAYS = 30

/** "Dec 28" for "2026-12-28", whatever time zone the browser is in. */
export function dayLabel(day, options) {
    return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
        ...options
    })
}

/** The days to read for a chosen `{ start, end }`, where a null end is open. It never starts before `historyStart` or
 *  ends after `today`. `hasHistory` is false when the whole period is before anything was kept, and `cutShort` true
 *  when part of it is. */
export function dispatchWindow({ end: chosenEnd, start: chosenStart }, historyStart, today) {
    const end = chosenEnd && chosenEnd < today ? chosenEnd : today
    const start = chosenStart && chosenStart > historyStart ? chosenStart : historyStart
    const recent = offsetIso(end, 1 - RECENT_DAYS)
    const hasHistory = end >= historyStart
    return {
        cutShort: hasHistory && start !== chosenStart,
        end,
        hasHistory,
        historyLabel: dayLabel(historyStart, { year: 'numeric' }),
        isLive: end === today,
        recentLabel: end === today ? `last ${RECENT_DAYS} days` : `${RECENT_DAYS} days to ${dayLabel(end)}`,
        recentStart: recent > historyStart ? recent : historyStart,
        start
    }
}
