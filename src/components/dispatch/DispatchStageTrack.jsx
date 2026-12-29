import React from 'react'

import { STAGE_FILL_CLS, STAGE_INK_CLS } from '../../constants/dispatch/DispatchStageConstants'
import { STAGE_LABELS, STAGES } from '../../utils/dispatch/DispatchTimerUtility'

const TRACK = STAGES.map(([stage]) => stage).filter((stage) => stage !== 'yard')

function dotClass(index, current) {
    if (index === current) return `h-2.5 w-2.5 ${STAGE_FILL_CLS[TRACK[index]]}`
    return `h-[5px] w-[5px] ${index < current ? 'bg-text-tertiary' : 'border border-text-tertiary bg-bg-primary'}`
}

/** How far a truck is through its trip: a dot for each stage, the current one large and in its colour,
 *  then the stage's name. A truck whose stage is not known shows only the name. */
export default function DispatchStageTrack({ stage }) {
    const current = TRACK.indexOf(stage)
    return (
        <div className="mt-1 flex h-4 items-center gap-1.5">
            {current >= 0 && (
                <span aria-hidden="true" className="relative flex shrink-0 items-center gap-0.5">
                    <span className="absolute inset-x-1 h-px bg-border-medium" />
                    {TRACK.map((name, index) => (
                        <span
                            key={name}
                            className={`relative rounded-full transition-colors duration-300 ease-out motion-reduce:transition-none ${dotClass(index, current)}`}
                        />
                    ))}
                </span>
            )}
            <span className={`whitespace-nowrap text-[12px] font-medium ${STAGE_INK_CLS[stage]}`}>
                {STAGE_LABELS[stage]}
            </span>
        </div>
    )
}
