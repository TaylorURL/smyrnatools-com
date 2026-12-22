import React from 'react'

/** A table column heading with a short note under it saying what the column counts. `className`
 *  sets the column's width, and the note wraps inside it. */
export default function DispatchColumnHead({ className, label, note, alignRight }) {
    return (
        <th scope="col" className={`${className} align-top`}>
            <span className="block">{label}</span>
            <span
                className={`mt-0.5 block max-w-[210px] text-[11px] font-normal leading-snug text-text-tertiary ${alignRight ? 'ml-auto' : ''}`}
            >
                {note}
            </span>
        </th>
    )
}
