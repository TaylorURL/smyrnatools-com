import React from 'react'

/** One cell in a `StatCardGrid`: a label, a number and an optional line under it. A smaller
 *  `Stat` for dialogs; it draws only its right and bottom borders. */
export default function StatCard({ label, value, sublabel, className = '' }) {
    return (
        <div
            className={`flex min-w-0 flex-col gap-0.5 border-b border-r border-border-light bg-bg-primary px-3 py-2.5 ${className}`}
        >
            <div className="truncate text-[12px] font-medium text-text-secondary">{label}</div>
            <div className="truncate font-heading text-[18px] font-semibold leading-tight tabular-nums text-text-primary">
                {value}
            </div>
            {sublabel && <div className="truncate text-[12px] text-text-tertiary">{sublabel}</div>}
        </div>
    )
}
