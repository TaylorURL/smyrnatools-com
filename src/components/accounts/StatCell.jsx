import React from 'react'

/** Single cell in the at-a-glance stat strip. Flat label / mono value / hint. */
export function StatCell({ hint, label, value }) {
    return (
        <div className="flex min-w-0 flex-col gap-1 border-r border-border-light bg-bg-primary px-4 py-3.5 last:border-r-0">
            <span className="text-[12px] text-text-secondary">{label}</span>
            <span className="truncate font-heading text-[22px] font-semibold leading-tight tracking-tight tabular-nums text-text-primary">
                {value}
            </span>
            {hint && <span className="truncate text-[11.5px] text-text-tertiary">{hint}</span>}
        </div>
    )
}
