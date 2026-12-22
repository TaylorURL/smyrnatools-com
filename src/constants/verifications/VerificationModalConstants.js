import { formatCentralDateTime } from '../../utils/plans/PlanUtility'

// Indexed directly by the 1-5 rating value; index 0 is unused.
export const RATING_LABELS = [null, 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent']

/** Formats an ISO date string with the user's locale. Returns '' for falsy input. */
export function formatVerificationDate(dateString) {
    if (!dateString) return ''
    return formatCentralDateTime(dateString)
}
