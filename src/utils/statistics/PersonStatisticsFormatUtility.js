import { formatCentralDate } from '../plans/PlanUtility'

/** Short date for the Pending Starts table, or "TBD" when there is none. */
export const formatPendingDate = (iso) => {
    if (!iso) return 'TBD'
    const date = new Date(`${iso}T00:00:00`)
    if (!Number.isFinite(date.getTime())) return 'TBD'
    return formatCentralDate(date)
}

/** Short date like `formatPendingDate`, from a full timestamp or a plain date. */
export const formatEventDate = (iso) => {
    if (!iso) return '—'
    const value = typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00` : iso
    const date = new Date(value)
    if (!Number.isFinite(date.getTime())) return '—'
    return formatCentralDate(date)
}

export const daysUntilLabel = (days) => {
    if (days == null) return 'TBD'
    if (days === 0) return 'today'
    if (days < 0) return `${Math.abs(days)} d late`
    if (days === 1) return 'tomorrow'
    return `in ${days} d`
}
