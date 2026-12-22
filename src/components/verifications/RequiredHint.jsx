import React from 'react'

/** What is still wrong with the control above it. */
export function RequiredHint({ children }) {
    return (
        <div className="flex items-start gap-2 text-xs text-text-primary">
            <i className="fas fa-exclamation-circle mt-0.5 text-[12px] text-status-danger" aria-hidden="true" />
            {children}
        </div>
    )
}
