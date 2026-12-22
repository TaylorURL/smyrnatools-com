import React from 'react'

/** One fact in the Overview snapshot: the label in a fixed column, the value
 *  and its context beside it — the same row the asset statistics use. */
export function HighlightRow({ hint, icon: _icon, label, value }) {
    return (
        <div className="grid grid-cols-[120px_minmax(0,1fr)] items-baseline gap-4 px-4 py-2 sm:grid-cols-[160px_minmax(0,1fr)] border-t border-border-light first:border-t-0">
            <div className="text-[13px] text-text-secondary">{label}</div>
            <div className="min-w-0">
                <span className="text-[14px] font-medium text-text-primary">{value}</span>
                {hint && <span className="ml-2 text-[12px] text-text-secondary">{hint}</span>}
            </div>
        </div>
    )
}
