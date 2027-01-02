import React from 'react'

/** Running while any truck is loading, on the road or on a job; shut down only once the plant is done for the
 *  day; no trucks running in between. Then the yards left to load and the schedule standing. */
export default function DispatchPlantStatus({ running, shutDown, yardsLeft, children }) {
    return (
        <div className="text-[12px] leading-tight">
            <div className="flex flex-wrap items-center gap-x-1 font-medium">
                <span
                    aria-hidden="true"
                    className={`mr-1 inline-block h-2 w-2 rounded-full ${running ? 'bg-status-active' : 'bg-text-tertiary'}`}
                />
                <span className={running ? 'text-text-primary' : 'text-text-secondary'}>
                    {running ? 'Running' : shutDown ? 'Shut Down' : 'No Trucks Running'}
                </span>
                {yardsLeft != null && (
                    <span className="font-normal tabular-nums text-text-secondary">
                        <span className="[@container_(max-width:1299px)]:hidden">· </span>
                        {yardsLeft ? `${Math.round(yardsLeft * 10) / 10} Yards Left` : 'No Yards Left'}
                    </span>
                )}
            </div>
            <div className="mt-0.5">{children}</div>
        </div>
    )
}
