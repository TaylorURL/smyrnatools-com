import React from 'react'

import { elapsedMs, formatElapsed, STAGE_LABELS, timerState } from '../../../utils/dispatch/DispatchTimerUtility'

/** The truck someone picked in the model: its number, operator, stage and time in the yard. */
export default function DispatchDroneTruck({ item, mixerInfo, now, onClose }) {
    const { onClock, stage, truck } = item
    const ms = onClock ? elapsedMs(truck.timer_started_at, now) : null
    return (
        <div className="absolute right-3 top-3 max-md:top-14 w-56 rounded-card border border-border-light bg-bg-primary p-3 shadow-modal animate-fade-in-fast motion-reduce:animate-none">
            <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                    <div className="font-mono text-[15px] font-medium text-text-primary">{truck.truck_name}</div>
                    <div className="truncate text-[13px] text-text-secondary">
                        {mixerInfo.get(truck.mixer_id)?.operatorName || 'No Operator'}
                    </div>
                </div>
                <button
                    type="button"
                    aria-label="Close"
                    onClick={onClose}
                    className="-mr-2 -mt-2 flex h-9 w-9 max-md:h-11 max-md:w-11 touch:h-11 touch:w-11 cursor-pointer items-center justify-center rounded-[4px] border-0 bg-transparent text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                    <i className="fas fa-xmark text-[12px]" aria-hidden="true" />
                </button>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2 text-[13px] text-text-primary">
                <span>{STAGE_LABELS[stage] || 'Parked'}</span>
                {ms !== null && (
                    <span
                        className={`font-semibold tabular-nums ${timerState(ms) === 'over' ? 'text-status-danger' : ''}`}
                    >
                        {formatElapsed(ms)} in Yard
                    </span>
                )}
            </div>
        </div>
    )
}
