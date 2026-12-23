const MS_PER_DAY = 86400000

/** Whole days an asset has had its status, counting the first day as one. Lists fall back to the
 *  creation date when there is no status change on record, so that date counts as not known: null. */
export function getStatusDays({ createdAt, status, statusChangedAt }) {
    if (!statusChangedAt || statusChangedAt === createdAt || status === 'Retired') return null
    return Math.max(1, Math.floor((Date.now() - new Date(statusChangedAt).getTime()) / MS_PER_DAY))
}
