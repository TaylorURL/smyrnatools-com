/** Status colours for pills and badges (`STATUS_TONE`) and for bars and history (`STATUS_COLOR`);
 *  keep the two in step. Charts use their own colours so statuses sharing a tone stay distinct. */

/** Status name → Badge tone. */
export const STATUS_TONE = {
    Active: 'success',
    'At Shop': 'info',
    'Down In Yard': 'danger',
    'In Shop': 'info',
    'Light Duty': 'warning',
    'No Hire': 'danger',
    'Pending Start': 'info',
    'Ready For Pickup': 'success',
    Retired: 'neutral',
    Sold: 'neutral',
    Spare: 'neutral',
    Stationary: 'info',
    Terminated: 'danger',
    'Third Party Work': 'neutral',
    Training: 'warning',
    'Waiting For Shop': 'warning'
}

/** Status name → CSS colour, from the themed `--status-*` tokens so it follows dark mode. */
export const STATUS_COLOR = {
    Active: 'var(--status-active)',
    'At Shop': 'var(--status-shop)',
    'Down In Yard': 'var(--status-danger)',
    'In Shop': 'var(--status-shop)',
    'Light Duty': 'var(--status-warning)',
    'No Hire': 'var(--status-danger)',
    'Pending Start': 'var(--status-shop)',
    'Ready For Pickup': 'var(--status-active)',
    Retired: 'var(--text-tertiary)',
    Sold: 'var(--text-tertiary)',
    Spare: 'var(--status-spare)',
    Stationary: 'var(--status-shop)',
    Terminated: 'var(--status-danger)',
    'Third Party Work': 'var(--status-spare)',
    Training: 'var(--status-warning)',
    'Waiting For Shop': 'var(--status-warning)'
}

/** What an unknown status is drawn in. */
export const FALLBACK_STATUS_COLOR = 'var(--text-tertiary)'
export const FALLBACK_STATUS_TONE = 'neutral'

export const getStatusTone = (status) => STATUS_TONE[status] || FALLBACK_STATUS_TONE

export const getStatusColor = (status) => STATUS_COLOR[status] || FALLBACK_STATUS_COLOR
