import React from 'react'

/** A label beside its value; on a phone the value goes under the label, so a control gets the full width. */
export function OperatorRow({ label, mono, required, value }) {
    return (
        <div className="flex flex-col gap-1 border-b border-border-light py-3 first:pt-0 last:border-b-0 last:pb-0 md:flex-row md:gap-4">
            <div className="shrink-0 text-xs font-medium leading-5 text-text-secondary md:w-[38%]">
                {label}
                {required && <span aria-hidden="true"> *</span>}
            </div>
            <div
                className={`min-w-0 flex-1 text-[13px] leading-5 text-text-primary ${mono ? 'font-mono tabular-nums' : ''}`}
            >
                {value}
            </div>
        </div>
    )
}
