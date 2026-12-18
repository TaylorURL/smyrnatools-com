import React from 'react'

const STAGE_LABELS = { loading: 'Loading', road: 'On Road', site: 'On Site' }

/** How many trucks a plant has working its jobs right now, split by where they are. */
export default function DispatchRotationCell({ rotation }) {
    if (!rotation?.trucks.length) return <span className="text-[12.5px] text-text-tertiary">None</span>
    const parts = ['loading', 'road', 'site']
        .filter((stage) => rotation[stage])
        .map((stage) => `${rotation[stage]} ${STAGE_LABELS[stage]}`)
    return (
        <div
            className="leading-tight"
            title={rotation.trucks.map(({ truck, stage }) => `${truck.truck_name}: ${STAGE_LABELS[stage]}`).join('\n')}
        >
            <span
                key={rotation.trucks.length}
                className="font-heading text-[18px] font-semibold tabular-nums text-text-primary animate-fade-in-fast motion-reduce:animate-none"
            >
                {rotation.trucks.length}
            </span>
            <div className="text-[11.5px] text-text-tertiary">{parts.join(' · ')}</div>
        </div>
    )
}
