import React from 'react'

import { STAGE_FILL_CLS } from '../../constants/dispatch/DispatchStageConstants'
import { STAGE_LABELS, STAGES } from '../../utils/dispatch/DispatchTimerUtility'

/** How many trucks a plant has working its jobs right now, as a strip where each stage is as wide as its
 *  share of them, with each colour's count and stage named under it, and how many of those in the yard are
 *  past their time. Trucks in internal transit, driving between plants with no load, are named last: they are
 *  out of the rotation, so neither the total nor the strip has them. */
export default function DispatchRotationCell({ rotation }) {
    if (!rotation?.trucks.length && !rotation?.transitTrucks.length)
        return <span className="text-[13px] text-text-secondary">None</span>
    const present = STAGES.filter(([stage]) => rotation[stage])
    const named = present.map(([stage, label]) => [stage, label, rotation[stage]])
    if (rotation.transitTrucks.length) named.push(['transit', STAGE_LABELS.transit, rotation.transitTrucks.length])
    const stages = [...rotation.trucks, ...rotation.transitTrucks.map((truck) => ({ stage: 'transit', truck }))]
    return (
        <div title={stages.map(({ truck, stage }) => `${truck.truck_name}: ${STAGE_LABELS[stage]}`).join('\n')}>
            <div className="flex items-center gap-2">
                <span
                    key={rotation.trucks.length}
                    className="min-w-6 shrink-0 font-heading text-[20px] font-semibold leading-none tabular-nums text-text-primary animate-fade-in-fast motion-reduce:animate-none"
                >
                    {rotation.trucks.length}
                </span>
                <div aria-hidden="true" className="flex min-w-0 flex-1 gap-0.5">
                    {present.map(([stage]) => (
                        <div
                            key={stage}
                            className={`h-2.5 min-w-2 basis-0 rounded-[2px] ${STAGE_FILL_CLS[stage]}`}
                            // eslint-disable-next-line react/forbid-dom-props
                            style={{ flexGrow: rotation[stage] }}
                        />
                    ))}
                </div>
                {rotation.over > 0 && (
                    <span className="shrink-0 whitespace-nowrap text-[12px] font-semibold text-status-danger">
                        {rotation.over} Over
                    </span>
                )}
            </div>
            <div className="mt-1 flex flex-wrap gap-x-2 text-[12px] leading-4 text-text-secondary">
                {named.map(([stage, label, count]) => (
                    <span key={stage} className="inline-flex items-center gap-1 whitespace-nowrap">
                        <span aria-hidden="true" className={`h-2 w-2 rounded-[2px] ${STAGE_FILL_CLS[stage]}`} />
                        <span className="font-semibold tabular-nums text-text-primary">{count}</span>
                        {label}
                    </span>
                ))}
            </div>
        </div>
    )
}
