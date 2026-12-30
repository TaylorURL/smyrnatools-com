/** Date helpers: parsing, formatting for the database and for display, and age checks. */
import { formatCentralDate, formatCentralDateTime, getCentralDay } from '../plans/PlanUtility'

type DateInput = Date | string | number | null | undefined

const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
] as const

function ordinalSuffix(day: number): string {
    if (day % 10 === 1 && day !== 11) return 'st'
    if (day % 10 === 2 && day !== 12) return 'nd'
    if (day % 10 === 3 && day !== 13) return 'rd'
    return 'th'
}

function parse(d: DateInput): Date | null {
    if (!d) return null
    const date = d instanceof Date ? d : new Date(d)
    return isNaN(date.getTime()) ? null : date
}

function parseLocalDate(dateString: DateInput): Date | null {
    if (!dateString) return null
    const str = String(dateString).split('T')[0]
    const [year, month, day] = str.split('-').map(Number)
    if (!year || !month || !day) return null
    const date = new Date(year, month - 1, day, 0, 0, 0, 0)
    return isNaN(date.getTime()) ? null : date
}

function daysSince(d: DateInput): number | null {
    const date = parse(d)
    if (!date) return null
    return Math.ceil((Date.now() - date.getTime()) / 86400000)
}

function formatDate(dateStr: string | null | undefined): string {
    if (!dateStr) return ''
    const isoDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
        ? dateStr
        : /^\d{4}-\d{2}-\d{2}T/.test(dateStr)
          ? dateStr.slice(0, 10)
          : null
    if (isoDateOnly) {
        const [y, m, d] = isoDateOnly.split('-').map((n) => parseInt(n, 10))
        if (!y || !m || !d) return dateStr
        const monthName = MONTH_NAMES[m - 1] || ''
        return `${monthName} ${d}${ordinalSuffix(d)}, ${y}`
    }
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return dateStr
    const formatted = formatCentralDate(date, { day: 'numeric', month: 'long', year: 'numeric' })
    const day = Number(getCentralDay(date).slice(8))
    return formatted.replace(`${day}`, `${day}${ordinalSuffix(day)}`)
}

function formatDateTime(dateStr: string | null | undefined): string {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return dateStr
    return formatCentralDateTime(date, {
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        month: 'short',
        year: 'numeric'
    })
}

function toDbDate(d: DateInput): string | null {
    if (!d) return null
    const date = d instanceof Date ? d : parseLocalDate(d)
    if (!date) return null
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${day} 00:00:00+00`
}

function toLocalDateString(d: DateInput): string {
    if (!d) return ''
    const date = d instanceof Date ? d : parseLocalDate(d)
    if (!date) return ''
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

/** Formats a Date to a database-compatible timestamp string: `YYYY-MM-DD HH:MM:SS+00`. */
function formatDateForDb(date: DateInput): string | null {
    if (!date) return null
    const d = date instanceof Date ? date : new Date(date)
    if (isNaN(d.getTime())) return null
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const h = String(d.getHours()).padStart(2, '0')
    const min = String(d.getMinutes()).padStart(2, '0')
    const s = String(d.getSeconds()).padStart(2, '0')
    return `${y}-${m}-${day} ${h}:${min}:${s}+00`
}

/** Returns a human-readable relative time string (e.g. "5m ago", "3d ago"). */
function formatTimeAgo(dateString: string | null | undefined): string {
    if (!dateString) return ''
    const diffMs = Date.now() - new Date(dateString).getTime()
    const mins = Math.floor(diffMs / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    if (days < 30) return `${days}d ago`
    return formatCentralDate(dateString)
}

const DateUtility = {
    daysSince,
    formatDate,
    formatDateForDb,
    formatDateTime,
    formatTimeAgo,
    parse,
    parseLocalDate,
    toDbDate,
    toLocalDateString
}

export default DateUtility
export { DateUtility }
