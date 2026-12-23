import React from 'react'

/** A row of filter buttons, each with how many it holds. One is on at a time. On a phone the row
 *  scrolls sideways. */
export default function CountedFilters({ label, onChange, options, value }) {
    return (
        <div role="group" aria-label={label} className="flex gap-1 overflow-x-auto p-2 md:flex-wrap">
            {options.map((option) => {
                const isOn = option.id === value
                return (
                    <button
                        key={option.id}
                        type="button"
                        aria-pressed={isOn}
                        onClick={() => onChange(option.id)}
                        className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-[4px] border px-3 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                            isOn
                                ? 'border-border-medium bg-bg-tertiary font-medium text-text-primary'
                                : 'border-transparent bg-transparent text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                        }`}
                    >
                        {option.label}
                        <span className="font-medium tabular-nums text-text-primary">
                            {option.count.toLocaleString()}
                        </span>
                    </button>
                )
            })}
        </div>
    )
}
