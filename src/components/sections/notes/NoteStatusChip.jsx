import React from 'react'

import { isStaleNote, NOTE_EXPIRY_MONTHS, noteExpiresAt } from '../../../utils/notes/StaleNoteUtility'
import { formatCentralDate } from '../../../utils/plans/PlanUtility'
import Badge from '../../badges/Badge'
import StaleNoteFlag from '../../notes/StaleNoteFlag'

/**
 * The one status a comment or issue carries, decided when it was written:
 * kept permanently, or counting down to the nightly timeout that marks it
 * resolved. Past thirty days the countdown gives way to the "May be out of
 * date" flag, which is the more useful thing to know by then. A resolved note
 * is history, so it is never doubted, and shows nothing unless it was kept.
 */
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
