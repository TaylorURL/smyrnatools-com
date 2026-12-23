import { PLAN_TIME_ZONE } from '../../constants/plans/PlanConstants'

// Smyrna's operations run on Central time regardless of where the dispatcher
// (or developer) is sitting, so "today" is always resolved in CST.

const CST_DATE_PARTS_FORMATTER = new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    timeZone: PLAN_TIME_ZONE,
    year: 'numeric'
})

/** Pull `{ year, month, day }` strings (zero-padded) for "now" in CST. */
const getCstDateParts = (date = new Date()) => {
    const parts = CST_DATE_PARTS_FORMATTER.formatToParts(date)
    const lookup = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value || ''
    return { day: lookup('day'), month: lookup('month'), year: lookup('year') }
}

/** Today's CST calendar date in `YYYY-MM-DD` — anchors the statistics
 *  time-range pickers and every "is the user looking at today" check. */
export const getTodayDate = () => {
    const { year, month, day } = getCstDateParts()
    return `${year}-${month}-${day}`
}

/** The Central-time date of a moment, as `YYYY-MM-DD`. UTC would put an afternoon under tomorrow. */
export const getCentralDay = (value: Date | string | number = new Date()) => {
    const at = value instanceof Date ? value : new Date(value)
    if (Number.isNaN(at.getTime())) return ''
    const { year, month, day } = getCstDateParts(at)
    return `${year}-${month}-${day}`
}

/** Formats a stored `YYYY-MM-DD` date in UTC, so a time zone can't show it as the day before. */
export const formatCentralCalendarDate = (
    value: string,
    options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }
) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value ?? ''))) return ''
    return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })
}

/** A service, chip or start date: the calendar day as stored, whatever time follows it. */
export const formatStoredDay = (value: Date | string) =>
    formatCentralCalendarDate((value instanceof Date ? value.toISOString() : String(value)).slice(0, 10), {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    })

/** An instant, written as the yard read it. */
export const formatCentralDate = (
    value: Date | string | number,
    options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }
) => {
    const at = value instanceof Date ? value : new Date(value)
    if (Number.isNaN(at.getTime())) return ''
    return at.toLocaleDateString('en-US', { ...options, timeZone: PLAN_TIME_ZONE })
}

/** An instant with the hour it happened at, as the yard read it. */
export const formatCentralDateTime = (
    value: Date | string | number,
    options: Intl.DateTimeFormatOptions = {
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        month: 'short',
        year: 'numeric'
    }
) => {
    const at = value instanceof Date ? value : new Date(value)
    if (Number.isNaN(at.getTime())) return ''
    return at.toLocaleString('en-US', { ...options, timeZone: PLAN_TIME_ZONE })
}

/** The hour alone, as the yard read it. */
export const formatCentralTime = (
    value: Date | string | number,
    options: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' }
) => {
    const at = value instanceof Date ? value : new Date(value)
    if (Number.isNaN(at.getTime())) return ''
    return at.toLocaleTimeString('en-US', { ...options, timeZone: PLAN_TIME_ZONE })
}
