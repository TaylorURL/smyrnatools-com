import React from 'react'

import { UNVERIFIED_LINE } from './YardTag'

/** Counted switches over the board. Pressing one lights the trucks it counts; pressing it again
 *  puts the board back. The icons are the ones the tags carry. */
export default function YardMarkSwitches({ activeId, marks, onChange, vehicles }) {
    return (
        <div
            role="group"
            aria-label="Light up trucks"
            className="flex min-w-0 items-center gap-2 max-md:-mx-4 max-md:overflow-x-auto max-md:px-4 max-md:[scrollbar-width:none] md:flex-wrap"
        >
            {marks.map((mark) => {
                const active = mark.id === activeId
                return (
                    <button
                        key={mark.id}
                        type="button"
                        aria-pressed={active}
                        disabled={mark.count === 0 && !active}
                        onClick={() => onChange(active ? null : mark.id)}
                        className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-[4px] border border-solid px-3 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-secondary disabled:cursor-default ${
                            active
                                ? 'border-text-primary bg-text-primary font-medium text-bg-primary'
                                : 'border-border-medium bg-bg-primary text-text-primary enabled:hover:bg-bg-hover disabled:text-text-secondary'
                        }`}
                    >
                        {mark.icon ? (
                            <i
                                className={`fas ${mark.icon} w-4 text-center text-xs ${active ? '' : mark.tone}`}
                                aria-hidden="true"
                            />
                        ) : (
                            <span
                                className={
                                    mark.id === 'shop'
                                        ? 'h-3 w-[3px] rounded-sm bg-status-shop'
                                        : `font-mono text-xs ${UNVERIFIED_LINE}`
                                }
                                aria-hidden="true"
                            >
                                {mark.id === 'shop' ? '' : '00'}
                            </span>
                        )}
                        {mark.label}
                        <span className="font-semibold tabular-nums">{mark.count}</span>
                        {mark.trucks > 0 && (
                            <span className={`tabular-nums ${active ? '' : 'text-text-secondary'}`}>
                                on {mark.trucks} {mark.trucks === 1 ? vehicles.replace(/s$/, '') : vehicles}
                            </span>
                        )}
                    </button>
                )
            })}
        </div>
    )
}
