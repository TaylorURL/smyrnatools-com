import React, { useState } from 'react'

import DispatchYardChip from './DispatchYardChip'

/** How many trucks a plant's yard shows before the rest fold behind a More button. */
const SHOWN = 3

/** Opens and closes the rest of a list kept short. Its reach is taller than its text, for a finger. */
export function MoreButton({ open, hidden, onToggle }) {
    return (
        <button
            type="button"
            aria-expanded={open}
            onClick={onToggle}
            className="relative cursor-pointer whitespace-nowrap rounded-[4px] border-0 bg-transparent p-0 text-[12px] font-medium text-text-primary before:absolute before:-inset-2 before:content-[''] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
        >
            {open ? 'Show Less' : `${hidden} More`}
        </button>
    )
}

/** A plant's trucks in the yard, longest first: three of them, in equal columns, and the rest behind More. */
export default function DispatchYardChips({ chips, stages, mixerInfo, now }) {
    const [open, setOpen] = useState(false)
    const shown = open ? chips : chips.slice(0, SHOWN)
    return (
        <div className="flex flex-wrap items-center gap-x-1">
            <div className="grid min-w-[138px] max-w-[480px] flex-1 grid-cols-[repeat(auto-fill,minmax(min(138px,100%),1fr))] items-center gap-1">
                {shown.map(([truck, kind]) => (
                    <DispatchYardChip
                        key={truck.samsara_id}
                        truck={truck}
                        kind={kind}
                        stage={stages.get(truck.samsara_id)}
                        operatorName={mixerInfo.get(truck.mixer_id)?.operatorName}
                        now={now}
                    />
                ))}
            </div>
            <span className="w-11 shrink-0">
                {chips.length > SHOWN && (
                    <MoreButton open={open} hidden={chips.length - SHOWN} onToggle={() => setOpen(!open)} />
                )}
            </span>
        </div>
    )
}
