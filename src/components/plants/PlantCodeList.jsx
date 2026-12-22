import React from 'react'

/** A picked plant code with its name and a remove button. `children` stands in for the name. */
export function PlantChip({ children, code, disabled = false, name, onRemove, removeLabel, title }) {
    return (
        <span
            title={title}
            className="inline-flex h-9 max-w-full items-center gap-2 rounded-[4px] border border-border-light bg-bg-secondary pl-3 text-[13px]"
        >
            <span className="shrink-0 font-mono font-semibold tabular-nums text-text-primary">{code}</span>
            {children || (name && <span className="min-w-0 truncate text-text-secondary">{name}</span>)}
            <button
                type="button"
                onClick={onRemove}
                disabled={disabled}
                aria-label={removeLabel}
                title={removeLabel}
                className="-my-px -mr-px flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary active:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
            >
                <i className="fas fa-times text-[12px]" aria-hidden="true" />
            </button>
        </span>
    )
}

/** Dialog rows inside a card, in as many ruled columns as fit. Only a phone's single column scrolls
 *  in a box. The grid is shifted out by 1px so its outer lines sit under the border. */
export function PlantRowGrid({ children, ...props }) {
    return (
        <div
            className="max-h-80 overflow-y-auto overflow-x-hidden rounded-card border border-border-light bg-bg-primary md:max-h-none md:overflow-y-hidden"
            {...props}
        >
            <div className="-mb-px -mr-px grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] [&>*]:border-r [&>*]:px-4">
                {children}
            </div>
        </div>
    )
}

/** The code in its fixed-width column, so names line up. */
export function PlantRowCode({ code }) {
    return <span className="w-12 shrink-0 truncate font-mono text-[12px] tabular-nums text-text-secondary">{code}</span>
}

/** Shown where the rows would be when there are none. */
export function PlantRowsEmpty({ children }) {
    return (
        <p className="m-0 rounded-card border border-border-light px-4 py-6 text-center text-[13px] text-text-secondary">
            {children}
        </p>
    )
}
