import React from 'react'

/** Joined buttons in one outline for picking one of a few options. The chosen one is pressed in.
 *  `icon` is a Font Awesome name such as "fa-list". */
export default function Switcher({ ariaLabel, iconOnly = false, onChange, options, value }) {
    return (
        <div
            role="group"
            aria-label={ariaLabel}
            className="inline-flex h-9 max-w-full shrink-0 items-stretch divide-x divide-border-medium overflow-hidden rounded-[4px] border border-border-medium bg-bg-primary"
        >
            {options.map((option) => {
                const isChosen = option.value === value
                return (
                    <button
                        type="button"
                        key={option.value}
                        onClick={() => onChange(option.value)}
                        aria-pressed={isChosen}
                        aria-label={iconOnly ? option.label : undefined}
                        title={iconOnly ? option.label : undefined}
                        className={`inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap border-y-0 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none ${
                            iconOnly ? 'w-9 px-0' : 'px-3'
                        } ${
                            isChosen
                                ? 'bg-bg-tertiary font-medium text-text-primary'
                                : 'bg-transparent text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                        }`}
                    >
                        {option.icon && <i className={`fas ${option.icon} text-[12px]`} aria-hidden="true" />}
                        {!iconOnly && option.label}
                    </button>
                )
            })}
        </div>
    )
}
