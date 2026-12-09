/* eslint-disable react/forbid-dom-props */
import React from 'react'

/** Average cleanliness per plant, with bars out of 5 stars. Bars turn red under 3 and yellow
 *  under 4, like the list view. */
export function CleanlinessPlantList({ accent, rows }) {
    if (!rows.length) {
        return (
            <div className="text-[12px] py-4 text-center text-text-tertiary">No cleanliness ratings recorded yet.</div>
        )
    }
    return (
        <div className="flex flex-col gap-1.5">
            {rows.map((row) => {
                const avg = row.avg ?? 0
                const pct = (avg / 5) * 100
                return (
                    <div key={row.code} className="flex items-center gap-2 text-[12px]">
                        <span className="font-mono tabular-nums w-12 shrink-0 text-text-primary">{row.code}</span>
                        <span className="flex-1 min-w-0 truncate text-text-secondary">{row.name}</span>
                        <div className="h-4 rounded-sm overflow-hidden relative shrink-0 bg-bg-tertiary w-24">
                            <div
                                className="h-full"
                                style={{
                                    background:
                                        avg < 3 ? 'var(--status-danger)' : avg < 4 ? 'var(--status-warning)' : accent,
                                    width: `${pct}%`
                                }}
                            />
                        </div>
                        <span className="font-mono tabular-nums font-semibold w-12 text-right shrink-0 text-text-primary">
                            {avg ? avg.toFixed(2) : '—'}
                        </span>
                        <span className="font-mono tabular-nums w-16 text-right shrink-0 text-text-tertiary">
                            {row.dirty > 0 ? `${row.dirty} dirty` : `${row.samples} rated`}
                        </span>
                    </div>
                )
            })}
        </div>
    )
}
