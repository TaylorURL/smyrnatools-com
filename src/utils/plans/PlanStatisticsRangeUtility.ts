import { fmtRange, parseIsoLocal } from './PlanStatisticsFormatUtility'
import { formatCentralDate, getTodayDate } from './PlanUtility'

import {
    daysBetween,
    endOfMonth,
    endOfQuarter,
    endOfYear,
    isoDate,
    mondayOf,
    offsetIso,
    startOfMonth,
    startOfQuarter,
    startOfYear
} from './PlanStatisticsDateUtility'

/** The current window's ISO endpoints. Both ends are null on the surfaces
 *  that show every record regardless of date. */
type PeriodRange = { current: { end: string | null; start: string | null } }

/** The current and comparison ranges, on calendar lines (Week is Mon to Sat, Month is 1st to last).
 *  The comparison is the previous period, or the same one a year earlier. */
export const buildRange = (
    period: string,
    anchorIso: string | null | undefined,
    comparison: string,
    customStart: string | null | undefined,
    customEnd: string | null | undefined
) => {
    // CST anchor for "no anchorIso supplied" — the dispatcher's "today"
    // is Smyrna's wall clock, not the browser's local timezone.
    const anchor = parseIsoLocal(anchorIso) || parseIsoLocal(getTodayDate()) || new Date()
    let startD: Date
    let endD: Date
    if (period === 'custom') {
        startD = parseIsoLocal(customStart || anchorIso) || anchor
        endD = parseIsoLocal(customEnd || anchorIso) || anchor
    } else if (period === 'day') {
        startD = new Date(anchor)
        endD = new Date(anchor)
    } else if (period === 'week') {
        startD = mondayOf(anchor) // Monday of this week
        endD = new Date(startD)
        endD.setDate(endD.getDate() + 5) // Saturday — Sunday excluded everywhere
    } else if (period === 'month') {
        startD = startOfMonth(anchor)
        endD = endOfMonth(anchor)
    } else if (period === 'quarter') {
        startD = startOfQuarter(anchor)
        endD = endOfQuarter(anchor)
    } else if (period === 'year') {
        startD = startOfYear(anchor)
        endD = endOfYear(anchor)
    } else {
        startD = new Date(anchor)
        endD = new Date(anchor)
    }
    const start = isoDate(startD)
    const end = isoDate(endD)
    const span = daysBetween(start, end)

    let prevStart: string | null = null
    let prevEnd: string | null = null
    if (comparison === 'previous') {
        if (period === 'day') {
            const d = new Date(startD)
            d.setDate(d.getDate() - 1)
            prevStart = isoDate(d)
            prevEnd = isoDate(d)
        } else if (period === 'week') {
            const ps = new Date(startD)
            ps.setDate(ps.getDate() - 7)
            const pe = new Date(ps)
            pe.setDate(pe.getDate() + 5)
            prevStart = isoDate(ps)
            prevEnd = isoDate(pe)
        } else if (period === 'month') {
            const ps = new Date(startD.getFullYear(), startD.getMonth() - 1, 1)
            const pe = new Date(startD.getFullYear(), startD.getMonth(), 0)
            prevStart = isoDate(ps)
            prevEnd = isoDate(pe)
        } else if (period === 'quarter') {
            const ps = new Date(startD.getFullYear(), startD.getMonth() - 3, 1)
            const pe = new Date(startD.getFullYear(), startD.getMonth(), 0)
            prevStart = isoDate(ps)
            prevEnd = isoDate(pe)
        } else if (period === 'year') {
            const ps = new Date(startD.getFullYear() - 1, 0, 1)
            const pe = new Date(startD.getFullYear() - 1, 11, 31)
            prevStart = isoDate(ps)
            prevEnd = isoDate(pe)
        } else {
            // Custom — match the same span just before the start.
            prevEnd = offsetIso(start, -1)
            prevStart = offsetIso(prevEnd, -(span - 1))
        }
    } else if (comparison === 'lastYear') {
        const ps = new Date(startD)
        const pe = new Date(endD)
        ps.setFullYear(ps.getFullYear() - 1)
        pe.setFullYear(pe.getFullYear() - 1)
        prevStart = isoDate(ps)
        prevEnd = isoDate(pe)
    }
    return {
        current: { end, start },
        previous: prevStart && prevEnd ? { end: prevEnd, start: prevStart } : null,
        span
    }
}

/** A label for the period, like "April 2026", "Q2 2026", a week's dates, or a single date. */
export const formatPeriodLabel = (period: string, range: PeriodRange) => {
    const sd = parseIsoLocal(range.current.start)
    const ed = parseIsoLocal(range.current.end)
    if (!sd || !ed) return fmtRange(range.current.start, range.current.end)
    if (period === 'day') {
        return formatCentralDate(sd, { day: 'numeric', month: 'short', weekday: 'short', year: 'numeric' })
    }
    if (period === 'month') {
        return formatCentralDate(sd, { month: 'long', year: 'numeric' })
    }
    if (period === 'quarter') {
        return `Q${Math.floor(sd.getMonth() / 3) + 1} ${sd.getFullYear()}`
    }
    if (period === 'year') {
        return String(sd.getFullYear())
    }
    return fmtRange(range.current.start, range.current.end)
}

/** Moves an ISO date forward or back one `period`: a day, 7 days, a month, or three months (same
 *  day of the month). */
export const shiftAnchor = (anchorIso: string | null | undefined, period: string, direction: number) => {
    // CST anchor for "no anchorIso supplied" — same reasoning as
    // `buildRange` above; defer to Smyrna's wall clock, not the browser.
    const base = parseIsoLocal(anchorIso) || parseIsoLocal(getTodayDate()) || new Date()
    if (period === 'day') {
        base.setDate(base.getDate() + direction)
    } else if (period === 'week') {
        base.setDate(base.getDate() + direction * 7)
    } else if (period === 'month') {
        base.setMonth(base.getMonth() + direction)
    } else if (period === 'quarter') {
        base.setMonth(base.getMonth() + direction * 3)
    } else if (period === 'year') {
        base.setFullYear(base.getFullYear() + direction)
    } else {
        base.setDate(base.getDate() + direction)
    }
    return isoDate(base)
}
