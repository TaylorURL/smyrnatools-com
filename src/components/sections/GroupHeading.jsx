/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { getStatusColor } from '../../constants/statuses/StatusPaletteConstants'

/** The heading of a group in a list: its name and count, and the button that folds it. `outOf`
 *  is how many there are when the group holds only some of them. `status` puts
 *  that status's colour beside the name. */
export default function GroupHeading({ count, isFolded, label, onToggle, outOf, status }) {
    return (
        <button
            type="button"
            aria-expanded={!isFolded}
            onClick={onToggle}
            className="flex h-9 w-full cursor-pointer items-center gap-2 border-none bg-transparent px-3 text-left text-[13px] text-text-primary transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
        >
            <i
                className={`fas fa-chevron-down w-3 text-center text-[10px] text-text-secondary transition-transform duration-150 motion-reduce:transition-none ${isFolded ? '-rotate-90' : ''}`}
                aria-hidden="true"
            />
            {status && (
                <span
                    className="h-2 w-2 shrink-0 rounded-[2px]"
                    style={{ background: getStatusColor(status) }}
                    aria-hidden="true"
                />
            )}
            <span className="truncate font-heading text-[14px] font-semibold">{label}</span>{' '}
            <span className="font-normal tabular-nums text-text-secondary">
                {outOf > count ? `${count} of ${outOf}` : count}
            </span>
        </button>
    )
}
