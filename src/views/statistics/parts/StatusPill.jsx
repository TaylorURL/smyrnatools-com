import React from 'react'

import Badge from '../../../components/badges/Badge'

/** Badge tone per `displayStatus` label, including the In-Shop sub-statuses.
 *  Anything unmapped reads as neutral. */
const STATUS_TO_TONE = {
    Active: 'success',
    'Down In Yard': 'danger',
    'In Shop': 'info',
    'Ready For Pickup': 'success',
    Retired: 'neutral',
    Spare: 'neutral',
    'Third Party Work': 'warning',
    'Waiting For Shop': 'warning'
}

/** Status chip for a table cell. Badge renders a neutral theme-tracking
 *  body, so the tone only tints the leading dot. */
export function StatusPill({ status }) {
    const tone = STATUS_TO_TONE[status] || 'neutral'
    return (
        <Badge tone={tone} size="md" weight="semibold" uppercase={false} className="tabular-nums">
            {status}
        </Badge>
    )
}
