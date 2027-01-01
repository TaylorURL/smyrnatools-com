import React from 'react'

import { STAGE_FILL_CLS } from '../../../constants/dispatch/DispatchStageConstants'
import { elapsedMs, formatElapsed, timerState } from '../../../utils/dispatch/DispatchTimerUtility'

export const TAG_CLS = 'pointer-events-none absolute left-0 top-0 opacity-0'

/** A running truck's number, over it, with its time in the yard beside it where there is room. A truck that is off has
 *  none. */
export default function DispatchDroneTag({ innerRef, item, now, small }) {
    const { onClock, stage, truck } = item
    const ms = onClock ? elapsedMs(truck.timer_started_at, now) : null
    const over = ms !== null && timerState(ms) === 'over'
    return (
        <div ref={innerRef} className={TAG_CLS}>
            <div
                className={`flex -translate-x-1/2 -translate-y-full items-center gap-1 whitespace-nowrap rounded-[3px] border bg-bg-primary leading-none ${small ? 'px-0.5 py-px text-[9px]' : 'px-1 py-0.5 text-[12px]'} ${over ? 'border-status-danger' : 'border-border-medium'}`}
            >
                <span
                    aria-hidden="true"
                    className={`h-2 w-1 shrink-0 rounded-[1px] ${STAGE_FILL_CLS[stage] || 'bg-border-medium'}`}
                />
                <span className={`font-mono font-medium ${over ? 'text-status-danger' : 'text-text-primary'}`}>
                    {truck.truck_name}
                </span>
                {ms !== null && !small && (
                    <span
                        className={`tabular-nums ${over ? 'font-semibold text-status-danger' : 'text-text-secondary'}`}
                    >
                        {formatElapsed(ms)}
                    </span>
                )}
            </div>
        </div>
    )
}
