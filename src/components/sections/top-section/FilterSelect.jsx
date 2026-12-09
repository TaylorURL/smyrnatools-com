/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { CONTROL } from '../../../constants/sections/TopSectionConstants'

/** A select with its own arrow drawn in the text colour. The "All" options send an empty value,
 *  which the filter hooks read as no filter. */
export const FilterSelect = ({ value, options, onChange, ariaLabel, className = '' }) => (
    <select
        className={`${CONTROL} appearance-none bg-no-repeat bg-[right_0.6rem_center] bg-[length:0.8rem_0.8rem] bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20fill=%22none%22%20viewBox=%220%200%2024%2024%22%20stroke=%22currentColor%22%3E%3Cpath%20stroke-linecap=%22round%22%20stroke-linejoin=%22round%22%20stroke-width=%222%22%20d=%22M19%209l-7%207-7-7%22/%3E%3C/svg%3E')] [color-scheme:light] dark:[color-scheme:dark] cursor-pointer py-0 pl-3 pr-8 hover:border-border-dark disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
        style={{ minWidth: 140 }}
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        aria-label={ariaLabel}
    >
        {options.map((opt) => (
            <option key={opt} value={opt === 'All Positions' || opt === 'All Freight' ? '' : opt}>
                {opt}
            </option>
        ))}
    </select>
)
