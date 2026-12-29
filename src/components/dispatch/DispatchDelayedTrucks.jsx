import React, { useState } from 'react'

import { formatClockTime } from '../../utils/dispatch/DispatchTimerUtility'
import { MoreButton } from './DispatchYardChips'

/** "47m" or "1h 05m". */
function shortDuration(ms) {
    const minutes = Math.max(0, Math.round(ms / 60000))
    if (minutes < 60) return `${minutes}m`
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

/** A plant's trucks held on a job site, kept to one line: the first, with a More button at the end of that
 *  row that opens the rest, and Show Less at the end of the last row to close them. `showAll` lists every
 *  one with no button. */
export default function DispatchDelayedTrucks({ trucks, mixerInfo, now, showAll }) {
    const [open, setOpen] = useState(false)
    if (!trucks.length) return <span className="text-[13px] text-text-secondary">None</span>
    const shown = open || showAll ? trucks : trucks.slice(0, 1)
    return (
        <div className={showAll ? 'flex flex-wrap gap-x-3' : ''}>
            {shown.map((truck, index) => (
                <div
                    key={truck.samsara_id}
                    className="flex flex-wrap items-baseline gap-x-2 text-[13px]"
                    title={`${mixerInfo.get(truck.mixer_id)?.operatorName || 'No operator'}, ${truck.site_address || 'job site'}, since ${formatClockTime(truck.site_since)}`}
                >
                    <span className="min-w-9 shrink-0 font-mono text-text-primary">{truck.truck_name}</span>
                    <span className="font-medium tabular-nums text-status-danger">
                        {shortDuration(now - new Date(truck.site_since).getTime())}
                    </span>
                    {!showAll && trucks.length > 1 && index === shown.length - 1 && (
                        <MoreButton open={open} hidden={trucks.length - 1} onToggle={() => setOpen(!open)} />
                    )}
                </div>
            ))}
        </div>
    )
}
