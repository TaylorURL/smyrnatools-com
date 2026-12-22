import React from 'react'

/** A table column heading with a short note under it saying what the column counts. `className`
 *  sets the column's width, and the note wraps inside it. The rule under it is drawn, not a border:
 *  a collapsed border scrolls away from a sticky heading. */
export default function DispatchColumnHead({ className = '', label, note, alignRight }) {
    return (
        <th
            scope="col"
            className={`relative px-3 py-2 align-top text-xs font-medium text-text-secondary after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border-light after:content-[''] ${alignRight ? 'text-right' : 'text-left'} ${className}`}
        >
            <span className="block">{label}</span>
            <span
                className={`mt-0.5 block max-w-[210px] font-normal leading-tight text-text-secondary ${alignRight ? 'ml-auto' : ''}`}
            >
                {note}
            </span>
        </th>
    )
}
