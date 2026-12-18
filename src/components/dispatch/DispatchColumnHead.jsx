import React from 'react'

/** A table column heading with one line under it saying what the column counts. */
export default function DispatchColumnHead({ className, label, note, alignRight }) {
    return (
        <th scope="col" className={`${className} align-bottom`}>
            <span className="block">{label}</span>
            <span
                className={`mt-0.5 block w-max max-w-[210px] whitespace-normal text-[11px] font-normal leading-snug text-text-tertiary ${alignRight ? 'ml-auto' : ''}`}
            >
                {note}
            </span>
        </th>
    )
}
