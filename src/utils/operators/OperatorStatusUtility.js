/** Badge colour for each operator status; unknown statuses are 'neutral'. */
const STATUS_TONE_MAP = {
    Active: 'success',
    'Light Duty': 'warning',
    'No Hire': 'danger',
    'Pending Start': 'info',
    Terminated: 'neutral',
    Training: 'warning'
}

export const getOperatorStatusTone = (status) => STATUS_TONE_MAP[status] || 'neutral'
