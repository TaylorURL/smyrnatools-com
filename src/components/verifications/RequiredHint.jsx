import React from 'react'

export function RequiredHint({ children }) {
    return (
        <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-text-primary">
            <i className="fas fa-exclamation-circle text-[10px]" />
            {children}
        </div>
    )
}
