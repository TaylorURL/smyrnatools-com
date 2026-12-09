import React from 'react'

/** Filled accent-color button — primary form actions. */
export function PrimaryButton({ children, disabled, icon, onClick, type = 'button' }) {
    return (
        <button type={type} onClick={onClick} disabled={disabled} className="btn-primary">
            {icon && <i className={`fas ${icon} text-[12px]`} aria-hidden="true" />}
            {children}
        </button>
    )
}
