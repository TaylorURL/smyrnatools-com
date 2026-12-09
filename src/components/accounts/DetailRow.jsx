import React from 'react'

/** Single label / value detail row used in the Profile tab's scope card. */
export function DetailRow({ label, mono, value }) {
    return (
        <div className="flex items-center justify-between border-b border-border-light py-3 last:border-b-0">
            <span className="text-[13px] text-text-secondary">{label}</span>
            <span className={`text-[14px] font-semibold text-text-primary ${mono ? 'font-mono tabular-nums' : ''}`}>
                {value}
            </span>
        </div>
    )
}
