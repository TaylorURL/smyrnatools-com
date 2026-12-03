import React from 'react'

import { isStaleNote, NOTE_EXPIRY_MONTHS, noteExpiresAt } from '../../../utils/notes/StaleNoteUtility'
import { formatCentralDate } from '../../../utils/plans/PlanUtility'
import Badge from '../../badges/Badge'
import StaleNoteFlag from '../../notes/StaleNoteFlag'

/** A note's status: kept, or counting down to auto-resolve. After 30 days it says "May be out of
 *  date" instead. A resolved note shows nothing unless it was kept. */
export default function NoteStatusChip({ createdAt, permanent, resolved = false }) {
    if (permanent) {
        return (
            <Badge tone="accent" size="xs" icon="thumbtack" title="Kept permanently, so it is never auto-resolved">
                Permanent
            </Badge>
        )
    }
    if (resolved) return null
    if (isStaleNote(createdAt)) return <StaleNoteFlag />
    const expiresAt = noteExpiresAt(createdAt)
    if (!expiresAt) return null
    return (
        <Badge
            tone="neutral"
            size="xs"
            icon="hourglass-half"
            title={`Marked resolved automatically ${NOTE_EXPIRY_MONTHS} months after it was written`}
        >
            Resolves {formatCentralDate(expiresAt, { day: 'numeric', month: 'short' })}
        </Badge>
    )
}
