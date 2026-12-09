import React from 'react'

/** Joined-button switcher — accepts a list of `{value, label, icon}` options.
 *  The chosen one is pressed in: darker fill, darker text. */
export function SegmentedControl({ onChange, options, value }) {
    return (
        <div className="inline-flex items-stretch overflow-hidden rounded-[4px] border border-border-medium bg-bg-primary">
            {options.map((opt) => {
                const active = value === opt.value
                return (
                    <button
                        type="button"
                        key={opt.value}
                        onClick={() => onChange(opt.value)}
                        aria-pressed={active}
                        className={`inline-flex h-9 items-center gap-2 border-0 border-r border-solid border-border-medium px-3.5 text-[13px] cursor-pointer transition-colors duration-150 ease-out last:border-r-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none ${
                            active
                                ? 'bg-bg-tertiary font-medium text-text-primary'
                                : 'bg-transparent text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                        }`}
                    >
                        {opt.icon && <i className={`fas ${opt.icon} text-[12px]`} aria-hidden="true" />}
                        {opt.label}
                    </button>
                )
            })}
        </div>
    )
}
