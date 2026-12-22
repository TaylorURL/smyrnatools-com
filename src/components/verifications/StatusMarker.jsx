import React from 'react'

const TONE_ICON = {
    attention: 'fa-exclamation-circle text-status-danger',
    done: 'fa-check-circle text-status-active',
    warn: 'fa-exclamation-triangle text-status-warning'
}

/** A step's state, told by shape as well as colour: done, missing, worth a look, or an empty ring
 *  for a step that never holds verifying back. The step's subtitle says the same in words. */
export function StatusMarker({ tone }) {
    return (
        <span className="flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
            {tone === 'optional' ? (
                <span className="h-4 w-4 rounded-full border-2 border-border-medium" />
            ) : (
                <i className={`fas ${TONE_ICON[tone]} text-[15px]`} />
            )}
        </span>
    )
}
