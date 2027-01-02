import React from 'react'

import { formatClockTime } from '../../../utils/dispatch/DispatchTimerUtility'
import DispatchBatchingRates from './DispatchBatchingRates'

/** Yards a plant has loaded an hour today, over the trucks it has loaded an hour. */
function HourlyRate({ rate }) {
    const loaded = `${Math.round(rate.yards * 10) / 10} yards in ${rate.loads} ${rate.loads === 1 ? 'truck' : 'trucks'}`
    const title =
        rate.loads === 1
            ? `${loaded}, at ${formatClockTime(rate.first)}`
            : `${loaded}, ${formatClockTime(rate.first)} to ${formatClockTime(rate.last)}`
    if (rate.yardsPerHour === null) {
        return (
            <span className="text-[13px] text-text-secondary" title={title}>
                Just Started
            </span>
        )
    }
    const yards = Math.round(rate.yardsPerHour)
    return (
        <div className="leading-tight" title={title}>
            <span
                key={yards}
                className="font-heading text-[20px] font-semibold leading-none tabular-nums text-text-primary animate-fade-in-fast motion-reduce:animate-none"
            >
                {yards}
            </span>
            <span className="ml-1 text-[13px] text-text-secondary">Yards</span>
            <div className="text-[12px] tabular-nums text-text-secondary">{rate.loadsPerHour.toFixed(1)} Trucks</div>
        </div>
    )
}

/** What a plant has loaded an hour today, beside how often it pre-loaded and fast batched. The two stack where
 *  the column is narrow. */
export default function DispatchLoadingRateCell({ rate }) {
    if (!rate) return <span className="text-[13px] text-text-secondary">{'\u2013'}</span>
    return (
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
            <HourlyRate rate={rate} />
            <DispatchBatchingRates batching={rate.batching} />
        </div>
    )
}
