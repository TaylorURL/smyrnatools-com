/* eslint-disable react/forbid-dom-props */
import React from 'react'

const barColor = (avg) => {
    if (avg < 3) return 'bg-status-danger'
    return avg < 4 ? 'bg-status-warning' : 'bg-accent [html.dark_&]:bg-accent-hover'
}

/** Average cleanliness per plant, with bars out of 5 stars. Bars turn red under 3 and yellow
 *  under 4, like the list view. On a phone the bar and figures drop under a long name. */
export function CleanlinessPlantList({ rows }) {
    if (!rows.length) {
        return (
            <div className="py-4 text-center text-[13px] text-text-secondary">No cleanliness ratings recorded yet.</div>
        )
    }
    return (
        <div className="flex flex-col gap-2">
            {rows.map((row) => {
                const avg = row.avg ?? 0
                return (
                    <div key={row.code} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                        <div className="flex min-w-0 grow basis-auto gap-2 md:basis-40 lg:w-52 lg:flex-none lg:basis-auto">
                            <span className="min-w-8 shrink-0 font-mono tabular-nums md:min-w-12 text-text-primary">
                                {row.code}
                            </span>
                            <span className="min-w-0 text-text-secondary">{row.name}</span>
                        </div>
                        <div className="ml-auto flex shrink-0 items-center gap-2 lg:flex-1">
                            <div className="h-4 w-24 overflow-hidden lg:flex-1 rounded-[3px] bg-bg-tertiary">
                                <div className={`h-full ${barColor(avg)}`} style={{ width: `${(avg / 5) * 100}%` }} />
                            </div>
                            <span className="w-10 text-right font-mono font-semibold tabular-nums text-text-primary">
                                {avg ? avg.toFixed(2) : '—'}
                            </span>
                            <span className="w-20 whitespace-nowrap text-right font-mono text-[12px] tabular-nums text-text-secondary">
                                {row.dirty > 0 ? `${row.dirty} dirty` : `${row.samples} rated`}
                            </span>
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
