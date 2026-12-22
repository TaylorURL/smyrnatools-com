import React from 'react'

/** On/off switch. `label` names it for screen readers; `onChange` gets the new state. */
export default function Toggle({
    'aria-describedby': describedBy,
    checked,
    disabled = false,
    label,
    onChange,
    size = 'default'
}) {
    const isSmall = size === 'small'
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-describedby={describedBy}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={`relative inline-flex shrink-0 cursor-pointer items-center rounded-full border p-0 transition-colors duration-150 before:absolute before:inset-x-0 before:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${
                isSmall ? 'h-[18px] w-8 before:-inset-y-2.5' : 'h-6 w-11 before:-inset-y-2'
            } ${checked ? 'border-accent bg-accent' : 'border-border-medium bg-bg-tertiary'}`}
        >
            <span
                aria-hidden="true"
                className={`rounded-full transition-transform duration-150 ease-out motion-reduce:transition-none ${
                    isSmall ? 'ml-0.5 h-3 w-3' : 'ml-[3px] h-4 w-4'
                } ${checked ? `bg-[var(--on-accent)] ${isSmall ? 'translate-x-3.5' : 'translate-x-5'}` : 'bg-text-tertiary'}`}
            />
        </button>
    )
}
