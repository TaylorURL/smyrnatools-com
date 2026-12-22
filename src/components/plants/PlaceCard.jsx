import React from 'react'

/** The card of the Plants and Regions grids. A click anywhere opens the place; the button
 *  around the code is the keyboard's way in. A button in `footer` must stop its own click. */
export default function PlaceCard({ badge, children, code, footer, label, mark, onSelect, subtitle }) {
    return (
        <div
            onClick={() => onSelect(code)}
            className="flex cursor-pointer flex-col rounded-card border border-border-light bg-bg-primary p-4 transition-colors duration-150 hover:border-border-medium"
        >
            <div className="mb-3 flex items-start gap-3">
                <div className="min-w-0 flex-1">
                    <button
                        type="button"
                        aria-label={label}
                        className="flex max-w-full cursor-pointer items-center gap-2 rounded-[4px] border-none bg-transparent p-0 text-left font-heading text-[15px] font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                    >
                        <span className="truncate">#{code}</span>
                        {mark}
                    </button>
                    <div className="min-w-0 break-words text-[13px] text-text-secondary">{subtitle}</div>
                </div>
                {badge}
            </div>
            <div className="grid grid-cols-2 gap-4 border-t border-border-light pt-3">{children}</div>
            {footer && <div className="mt-auto pt-4">{footer}</div>}
        </div>
    )
}

/** One labelled value on the card. `wide` gives it the whole row. */
export function PlaceCardField({ label, value, wide = false }) {
    return (
        <div className={`flex min-w-0 flex-col ${wide ? 'col-span-2' : ''}`}>
            <span className="text-xs font-medium text-text-secondary">{label}</span>
            <span className="min-w-0 break-words text-[13px] text-text-primary">{value}</span>
        </div>
    )
}
