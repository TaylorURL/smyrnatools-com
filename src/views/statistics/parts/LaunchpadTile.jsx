import React from 'react'

/** A tile that opens one statistics section — the same tile the asset
 *  overview uses. */
export function LaunchpadTile({ hint, icon: _icon, label, onSelect, section, value }) {
    return (
        <button
            type="button"
            onClick={() => onSelect?.(section)}
            className="group flex flex-col gap-1 items-start rounded-card border border-border-light bg-bg-primary cursor-pointer px-4 py-3 text-left transition-colors duration-150 ease-out hover:border-border-medium hover:bg-bg-hover motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
            <span className="text-[12px] text-text-secondary">{label}</span>
            <span className="font-heading text-[24px] font-semibold leading-tight tabular-nums text-text-primary">
                {value}
            </span>
            {hint && <span className="text-[12px] text-text-tertiary">{hint}</span>}
            <span className="mt-1 text-[12px] font-medium text-text-secondary group-hover:text-text-primary">
                Open →
            </span>
        </button>
    )
}
