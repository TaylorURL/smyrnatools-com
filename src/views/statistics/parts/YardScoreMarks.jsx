/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { FEW_DAY_VISITS } from '../../../utils/dispatch/DispatchScoreUtility'

/** How a plant stands against the region, in the order the page lists them. */
export const YARD_BANDS = [
    { color: 'var(--status-active)', id: 'ahead', label: 'Ahead of the Region' },
    { color: 'var(--text-secondary)', id: 'near', label: 'Near the Region' },
    { color: 'var(--status-danger)', id: 'behind', label: 'Behind the Region' }
]

export const bandColor = (id) => YARD_BANDS.find((band) => band.id === id).color
export const dayColor = (score, region) => (score >= region ? 'var(--status-active)' : 'var(--status-danger)')

/** "Dec 28" for "2026-12-28", whatever time zone the browser is in. */
export function dayLabel(day) {
    return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' })
}

/** Where a score sits from 0 to 100, joined to the region's line so the side and the distance both show. */
export function ScoreTrack({ band, region, score }) {
    const color = bandColor(band)
    return (
        <span aria-hidden="true" className="relative block h-full min-h-9 w-full">
            <span className="absolute inset-x-0 top-1/2 h-px bg-border-light" />
            <span
                className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-text-primary/50"
                style={{ left: `${region}%` }}
            />
            <span
                className="absolute top-1/2 h-2 -translate-y-1/2"
                style={{
                    background: color,
                    left: `${Math.min(score, region)}%`,
                    width: `${Math.abs(score - region)}%`
                }}
            />
            <span
                className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg-primary"
                style={{ background: color, left: `${score}%` }}
            />
        </span>
    )
}

/** A small bar per day, as tall as the day's score. A day with few visits is faint. */
export function DayBars({ days, region, scores }) {
    return (
        <span aria-hidden="true" className="flex h-7 items-end gap-1">
            {days.map((day) => {
                const entry = scores?.get(day)
                const title = entry ? `${entry.score}%, ${entry.visits} yard visits` : 'No yard visits'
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
                                    background: dayColor(entry.score, region),
                                    height: `${Math.max(entry.score, 5)}%`,
                                    opacity: entry.visits < FEW_DAY_VISITS ? 0.35 : 0.85
                                }}
                            />
                        )}
                    </span>
                )
            })}
        </span>
    )
}
