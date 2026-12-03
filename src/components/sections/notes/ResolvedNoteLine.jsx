import React from 'react'

import { NOTE_EXPIRY_MONTHS } from '../../../utils/notes/StaleNoteUtility'
import Badge from '../../badges/Badge'

/** Says when a note was resolved, and that it timed out if the nightly job resolved it after
 *  `NOTE_EXPIRY_MONTHS`. `when` is the formatted date. */
export default function ResolvedNoteLine({ autoResolved = false, when }) {
    if (!autoResolved) {
        return <p className="m-0 text-[12px] text-text-secondary">Resolved {when}</p>
    }
    return (
        <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-text-secondary">
            <Badge
                tone="neutral"
                size="xs"
                icon="hourglass-end"
                title={`Marked resolved automatically because it was ${NOTE_EXPIRY_MONTHS} months old and not kept permanently`}
            >
                Timed out
            </Badge>
            <span>
                Auto-resolved {when} after {NOTE_EXPIRY_MONTHS} months
            </span>
        </p>
    )
}
