import React from 'react'

/** A table column heading with a short note under it saying what the column counts. The note is what
 *  sets the width of a column with narrow cells; `noteWidth` changes how wide it runs. */
export default function DispatchColumnHead({ className, label, note, noteWidth = 'max-w-[210px]', alignRight }) {
    return (
        <th scope="col" className={`${className} align-top`}>
            <span className="block">{label}</span>
            <span
                className={`mt-0.5 block w-max ${noteWidth} whitespace-normal text-[11px] font-normal leading-snug text-text-tertiary ${alignRight ? 'ml-auto' : ''}`}
            >
                {note}
            </span>
        </th>
    )
}
