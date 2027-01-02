import React from 'react'

/** A label with its value, or a control, at the far end of the row. */
export function AccountDetailRow({ children, label, mono }) {
    return (
        <div className="flex min-h-12 items-center justify-between gap-4 border-t border-border-light py-1 text-[13px]">
            <span className="shrink-0 text-text-secondary">{label}</span>
            <span
                className={`min-w-0 break-words text-right font-medium text-text-primary ${mono ? 'font-mono tabular-nums' : ''}`}
            >
                {children}
            </span>
        </div>
    )
}
