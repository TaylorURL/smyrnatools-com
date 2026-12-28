import React from 'react'

import { STAGE_FILL_CLS } from '../../constants/dispatch/DispatchStageConstants'
import { STAGE_LABELS, STAGES } from '../../utils/dispatch/DispatchTimerUtility'

/** How many trucks a plant has working its jobs right now, as a strip where each stage is as wide as its
 *  share of them, and how many of those in the yard are past their time. */
export default function DispatchRotationCell({ rotation }) {
    if (!rotation?.trucks.length) return <span className="text-[13px] text-text-secondary">None</span>
    return (
        <div
            className="flex flex-wrap items-start gap-x-2"
            title={rotation.trucks.map(({ truck, stage }) => `${truck.truck_name}: ${STAGE_LABELS[stage]}`).join('\n')}
        >
            <span
                key={rotation.trucks.length}
                className="min-w-6 shrink-0 pt-px font-heading text-[20px] font-semibold leading-none tabular-nums text-text-primary animate-fade-in-fast motion-reduce:animate-none"
            >
                {rotation.trucks.length}
            </span>
            <div className="flex min-w-[72px] flex-1 gap-0.5 pt-1">
                {STAGES.filter(([stage]) => rotation[stage]).map(([stage, label]) => (
                    <div
                        key={stage}
                        className="min-w-3 basis-0"
                        // eslint-disable-next-line react/forbid-dom-props
                        style={{ flexGrow: rotation[stage] }}
                    >
                        <div aria-hidden="true" className={`h-2.5 rounded-[2px] ${STAGE_FILL_CLS[stage]}`} />
                        <div className="mt-0.5 text-center text-[12px] font-medium leading-tight tabular-nums text-text-primary">
                            {rotation[stage]}
                            <span className="sr-only"> {label}</span>
                        </div>
                    </div>
                ))}
            </div>
            <span className="w-11 shrink-0 whitespace-nowrap pt-px text-[12px] font-semibold text-status-danger">
                {rotation.over > 0 && `${rotation.over} Over`}
            </span>
        </div>
    )
}
