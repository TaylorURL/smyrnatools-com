import React, { useState } from 'react'

import DispatchYardChip from './DispatchYardChip'

/** How many trucks a plant's yard shows on one line before the rest fold behind a More button. */
const SHOWN = 3

/** A plant's trucks in the yard, longest first: three on one line, and the rest behind More. */
export default function DispatchYardChips({ chips, mixerInfo, now }) {
    const [open, setOpen] = useState(false)
    const shown = open ? chips : chips.slice(0, SHOWN)
    return (
        <div className={`flex items-center gap-1.5 ${open ? 'flex-wrap' : 'flex-nowrap'}`}>
            {shown.map(([truck, kind]) => (
                <DispatchYardChip
                    key={truck.samsara_id}
                    truck={truck}
                    kind={kind}
                    operatorName={mixerInfo.get(truck.mixer_id)?.operatorName}
                    now={now}
                />
            ))}
            {chips.length > SHOWN && (
                <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpen(!open)}
                    className="ml-1 cursor-pointer whitespace-nowrap border-0 bg-transparent p-0 text-[12px] font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                    {open ? 'Show Less' : `${chips.length - SHOWN} More`}
                </button>
            )}
        </div>
    )
}
