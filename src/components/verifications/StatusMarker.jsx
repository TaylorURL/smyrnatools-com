import React from 'react'

import Badge from '../badges/Badge'

const STATUS_TO_TONE = {
    attention: 'danger',
    done: 'success',
    info: 'info',
    warn: 'warning'
}

const STATUS_ICON = {
    attention: 'circle',
    done: 'check',
    info: 'circle',
    warn: 'circle'
}

/** Marker at the start of a section header: the `count` if given, otherwise the tone's icon. */
export function StatusMarker({ tone = 'info', count }) {
    const resolvedTone = STATUS_TO_TONE[tone] ?? 'info'
    return (
        <Badge
            tone={resolvedTone}
            size="sm"
            shape="pill"
            weight="bold"
            icon={count == null ? STATUS_ICON[tone] : undefined}
            className="h-5 min-w-5 justify-center"
            aria-label={typeof count === 'number' ? `${count} item${count === 1 ? '' : 's'}` : undefined}
        >
            {count != null ? count : null}
        </Badge>
    )
}
