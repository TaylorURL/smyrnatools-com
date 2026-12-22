import React from 'react'

/** One step of the checklist: its state, title and what it still needs, opening to its controls. */
export function Section({ children, expanded, onToggle, status, subtitle, title }) {
    return (
        <div className="overflow-hidden rounded-card border border-border-light bg-bg-primary">
            <h3 className="m-0 font-heading text-[15px] font-semibold leading-tight text-text-primary">
                <button
                    type="button"
                    onClick={onToggle}
                    className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 border-none bg-transparent px-4 py-3 text-left font-heading transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none"
                    aria-expanded={expanded}
                >
                    {status}
                    <span className="min-w-0 flex-1">
                        <span className="block">{title}</span>
                        <span className="mt-1 block font-sans text-xs font-normal leading-tight text-text-secondary">
                            {subtitle}
                        </span>
                    </span>
                    <i
                        className={`fas fa-chevron-down text-[12px] text-text-tertiary transition-transform duration-200 motion-reduce:transition-none ${
                            expanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                    />
                </button>
            </h3>
            {expanded && <div className="border-t border-border-light p-4">{children}</div>}
        </div>
    )
}
