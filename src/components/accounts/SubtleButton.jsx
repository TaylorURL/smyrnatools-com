import React from 'react'

/** Outlined secondary button — the destructive variant is red. */
export function SubtleButton({ children, danger = false, disabled = false, icon, onClick, type = 'button' }) {
    return (
        <button type={type} onClick={onClick} disabled={disabled} className={danger ? 'btn-danger' : 'btn-secondary'}>
            {icon && <i className={`fas ${icon} text-[12px]`} aria-hidden="true" />}
            {children}
        </button>
    )
}
