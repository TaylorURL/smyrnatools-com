import { formatCentralDateTime } from '../plans/PlanUtility'

/** Formats an ISO date string with the user's locale. Returns '' for falsy input. */
export function formatVerificationDate(dateString) {
    if (!dateString) return ''
    return formatCentralDateTime(dateString)
}
