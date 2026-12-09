import React from 'react'

/** iOS-style toggle switch. */
export function Toggle({ accentColor, ariaLabel, checked, onChange }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={ariaLabel}
            onClick={onChange}
            className="relative inline-flex h-6 w-11 shrink-0 rounded-full border border-border-medium transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none"
            style={{ background: checked ? accentColor : 'var(--bg-tertiary)' }}
        >
            <span
                className="absolute top-1/2 h-[18px] w-[18px] -translate-y-1/2 rounded-full bg-white shadow-sm transition duration-200 ease-out motion-reduce:transition-none"
                style={{ left: checked ? 22 : 2 }}
            />
        </button>
    )
}
