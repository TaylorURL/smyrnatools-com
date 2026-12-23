import React from 'react'

import {
    elapsedMs,
    formatClockTime,
    formatElapsed,
    NO_SIGNAL_MS,
    STAGE_LABELS,
    timerState
} from '../../utils/dispatch/DispatchTimerUtility'

const TIMER_TEXT_CLS = {
    over: 'text-status-danger',
    parked: 'text-text-secondary',
    running: 'text-text-primary',
    warning: 'text-status-warning'
}

function noSignalNote(truck, now) {
    if (!truck.location_at || now - new Date(truck.location_at).getTime() < NO_SIGNAL_MS) return null
    return `No signal since ${formatClockTime(truck.location_at)}`
}

/** "Jovanny G." from "Jovanny Galarza". */
function shortName(name) {
    if (!name) return 'No Operator'
    const [first, last] = name.trim().split(/\s+/)
    return last ? `${first} ${last[0]}.` : first
}

const CHIP_CLS = {
    over: 'border-status-danger/30 bg-status-danger/[0.06]',
    parked: 'border-border-light bg-bg-secondary',
    running: 'border-border-light bg-bg-primary',
    warning: 'border-status-warning/60 bg-bg-primary'
}

/** One yard truck: its number, rotation stage, operator and clock. A parked truck has no stage. */
export default function DispatchYardChip({ truck, kind, stage, operatorName, now }) {
    const ms = kind === 'clock' ? elapsedMs(truck.timer_started_at, now) : null
    const state = timerState(ms)
    const signal = noSignalNote(truck, now)
    const sub = signal ? 'No Signal' : !truck.engine_on ? 'Engine Off' : shortName(operatorName)
    const title = [
        operatorName || 'No operator',
        kind === 'clock' && `in since ${formatClockTime(truck.timer_started_at)}`,
        kind === 'parked' && 'parked, clock not started',
        signal
    ]
        .filter(Boolean)
        .join(', ')
    return (
        <div
            className={`inline-flex max-w-full items-center gap-1 rounded-[3px] border px-2 py-1 transition-colors duration-300 ease-out animate-pop-in motion-reduce:animate-none motion-reduce:transition-none ${CHIP_CLS[state]}`}
            title={title}
        >
            <div className="min-w-0 leading-tight">
                <div className="flex items-baseline gap-1 whitespace-nowrap leading-none">
                    <span className="font-mono text-[12px] font-medium text-text-primary">{truck.truck_name}</span>
                    {stage && <span className="text-[12px] text-text-secondary">{STAGE_LABELS[stage]}</span>}
                </div>
                <div
                    className={`truncate text-[12px] ${signal ? 'font-medium text-[var(--notice-warning-strong)]' : 'text-text-secondary'}`}
                >
                    {sub}
                </div>
            </div>
            {kind === 'clock' && (
                <span
                    className={`font-heading text-[15px] font-semibold leading-none tabular-nums ${TIMER_TEXT_CLS[state]}`}
                    aria-label={`${formatElapsed(ms)} in the yard`}
                >
                    {formatElapsed(ms)}
                </span>
            )}
        </div>
    )
}
