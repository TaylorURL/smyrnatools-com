/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { dayLabel } from '../../../utils/dispatch/DispatchPeriodUtility'
import { REGULAR_SHARE } from '../../../utils/dispatch/DispatchStaffingUtility'
import { ScoreTrack } from './YardScoreMarks'

/** How often a plant is short, in the order the page lists them. `track` is the yard band with the same color. */
export const STAFFING_BANDS = [
    { color: 'var(--status-danger)', id: 'often', label: 'Often Short', track: 'behind' },
    { color: 'var(--text-secondary)', id: 'some', label: 'Sometimes Short', track: 'near' },
    { color: 'var(--status-active)', id: 'never', label: 'Never Short', track: 'ahead' }
]

/** The share of days run that makes a plant often short, in percent. */
export const OFTEN_LINE = Math.round(REGULAR_SHARE * 100)

export const staffingBand = (id) => STAFFING_BANDS.find((band) => band.id === id)

/** A short day wins over an overstaffed one, since borrowed operators can make a day both. */
export function dayResult({ extra, short }) {
    if (short) return { color: 'var(--status-danger)', text: `${short} short` }
    if (extra) return { color: 'var(--status-warning)', text: `${extra} extra` }
    return { color: 'var(--status-active)', text: 'Just enough' }
}

/** Where a plant's share of short days sits from 0 to 100, joined to the line that makes it often short. */
export function ShortTrack({ band, share }) {
    return <ScoreTrack band={staffingBand(band).track} region={OFTEN_LINE} score={share} />
}

/** A small bar per day, as tall as the operators needed that day, in the color of the day's result. */
export function StaffingDayBars({ byDay, days }) {
    const most = Math.max(1, ...[...byDay.values()].map((entry) => entry.needed))
    return (
        <span aria-hidden="true" className="flex h-7 items-end gap-1">
            {days.map((day) => {
                const entry = byDay.get(day)
                const title = entry ? `${entry.needed} needed, ${dayResult(entry).text.toLowerCase()}` : 'Did not run'
                return (
                    <span
                        key={day}
                        title={`${dayLabel(day)}: ${title}`}
                        className="relative h-full flex-1 bg-bg-tertiary"
                    >
                        {entry && (
                            <span
                                className="absolute inset-x-0 bottom-0"
                                style={{
                                    background: dayResult(entry).color,
                                    height: `${Math.max((entry.needed / most) * 100, 5)}%`,
                                    opacity: 0.85
                                }}
                            />
                        )}
                    </span>
                )
            })}
        </span>
    )
}
