import React from 'react'

/** A plant's number with its name beside it. The name wraps in its own space, and drops under the
 *  number only where its longest word does not fit beside it. */
export default function DispatchPlantName({ plant }) {
    return (
        <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="shrink-0 font-mono text-[12px] text-text-secondary">{plant.plant_code}</span>
            <span className="min-w-0 flex-[1_1_min-content] break-words font-heading text-[15px] font-semibold leading-tight text-text-primary">
                {plant.plant_name}
            </span>
        </div>
    )
}
