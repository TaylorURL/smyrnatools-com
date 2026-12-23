import React from 'react'

import { STAGE_LABELS, STAGES } from '../../utils/dispatch/DispatchTimerUtility'

/** How many trucks a plant has working its jobs right now, split by where they are. */
export default function DispatchRotationCell({ rotation }) {
    if (!rotation?.trucks.length) return <span className="text-[13px] text-text-secondary">None</span>
    const parts = STAGES.filter(([stage]) => rotation[stage]).map(
        ([stage, label]) => `${rotation[stage]}\u00a0${label}`
    )
    return (
        <div
            className="leading-tight"
            title={rotation.trucks.map(({ truck, stage }) => `${truck.truck_name}: ${STAGE_LABELS[stage]}`).join('\n')}
        >
            <span
                key={rotation.trucks.length}
                className="font-heading text-[20px] font-semibold leading-none tabular-nums text-text-primary animate-fade-in-fast motion-reduce:animate-none"
            >
                {rotation.trucks.length}
            </span>
            <div className="text-[12px] text-text-secondary">{parts.join('\u00a0· ')}</div>
        </div>
    )
}
