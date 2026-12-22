import React from 'react'

import { CONTROL } from '../../../constants/sections/TopSectionConstants'

/** A toolbar select. Options are plain strings or `{ value, label }`. The "All" strings send an
 *  empty value, which the filter hooks read as no filter. */
export const FilterSelect = ({ value, options, onChange, ariaLabel }) => (
    <select
        className={`${CONTROL} w-full cursor-pointer bg-[length:1rem] py-0 pl-3 pr-9 hover:bg-bg-hover disabled:cursor-not-allowed disabled:opacity-50 md:w-auto md:min-w-[140px]`}
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        aria-label={ariaLabel}
    >
        {options.map((option) => {
            const { value: optionValue, label } =
                typeof option === 'string'
                    ? { label: option, value: option === 'All Positions' || option === 'All Freight' ? '' : option }
                    : option
            return (
                <option key={optionValue} value={optionValue}>
                    {label}
                </option>
            )
        })}
    </select>
)
