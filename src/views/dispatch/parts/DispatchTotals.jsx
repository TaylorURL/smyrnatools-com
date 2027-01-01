import React from 'react'

import DispatchStageLegend from './DispatchStageLegend'

function Count({ label, value, tone }) {
    return (
        <span className="inline-flex items-baseline gap-2">
            <span
                key={value}
                className={`font-heading text-[20px] font-semibold leading-none tabular-nums transition-colors duration-300 animate-fade-in-fast motion-reduce:animate-none ${tone || 'text-text-primary'}`}
            >
                {value}
            </span>
            <span className="text-[13px] text-text-secondary">{label}</span>
        </span>
    )
}

/** The day's totals over every plant, and what each stage's colour means. */
export default function DispatchTotals({ rows, yards, children }) {
    const sum = (read) => rows.reduce((n, row) => n + (read(row) || 0), 0)
    const yardage = (field) =>
        yards ? Math.round(sum(({ ordered }) => Number(ordered?.[field]))).toLocaleString() : '\u2013'
    const behind = sum(({ late }) => (late.length ? 1 : 0))
    const delayed = sum(({ sites }) => sites.length)
    const danger = (n) => (n ? 'text-status-danger' : undefined)
    return (
        <div className="flex shrink-0 items-center gap-4 px-4 pb-3 pt-3 md:px-6">
            <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-1 xl:gap-x-8">
                <Count label="Total Yardage" value={yardage('total')} />
                <Count label="Remaining Yardage" value={yardage('remaining')} />
                <Count label="Trucks in Rotation" value={sum(({ rotation }) => rotation?.trucks.length)} />
                <Count label="Plants Behind Schedule" value={behind} tone={danger(behind)} />
                <Count label="Trucks Delayed (1+ Hour on Site)" value={delayed} tone={danger(delayed)} />
                <DispatchStageLegend showYard={rows.some(({ rotation }) => rotation?.yard)} />
            </div>
            {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
        </div>
    )
}
