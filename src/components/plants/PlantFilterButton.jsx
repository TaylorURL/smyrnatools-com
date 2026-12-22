import React from 'react'

import { CONTROL } from '../../constants/sections/TopSectionConstants'

/** The toolbar's plant filter, which opens `PlantDropdownModal`. */
function PlantFilterButton({ displayText, onClick }) {
    const name = `Filter by plant: ${displayText}`
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={name}
            aria-haspopup="dialog"
            title={name}
            className={`${CONTROL} inline-flex w-full cursor-pointer items-center gap-2 px-3 hover:bg-bg-hover md:w-auto`}
        >
            <i className="fas fa-industry text-[12px] text-text-tertiary" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-left md:max-w-[200px]">{displayText}</span>
            <i className="fas fa-chevron-down text-[10px] text-text-tertiary" aria-hidden="true" />
        </button>
    )
}

export default PlantFilterButton
