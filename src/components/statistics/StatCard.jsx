import React from 'react'

/** One cell in a `StatCardGrid`: a label, a number and an optional line under it. A smaller
 *  `Stat` for dialogs; it draws only its right and bottom borders. */
export default function StatCard({ label, value, sublabel }) {
    return (
        <div className="flex min-w-0 flex-col gap-1 border-b border-r border-border-light bg-bg-primary px-4 py-3">
            <div className="text-[12px] font-medium text-text-secondary">{label}</div>
            <div className="break-words font-heading text-[20px] font-semibold leading-tight tabular-nums text-text-primary">
                {value}
            </div>
            {sublabel && <div className="text-[12px] text-text-secondary">{sublabel}</div>}
        </div>
    )
}
