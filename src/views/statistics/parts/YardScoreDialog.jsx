/* eslint-disable react/forbid-dom-props */
import React from 'react'

import Dialog from '../../../components/dialogs/Dialog'
import { Stat, StatGroup } from '../../../components/layout/Panel'
import { dayLabel } from '../../../utils/dispatch/DispatchPeriodUtility'
import { yardHours, yardMinutes } from '../../../utils/dispatch/DispatchScoreUtility'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { bandColor, dayColor } from './YardScoreMarks'

/** One plant's figures for the period, then its score on each of the 30 days before its end that any plant ran. */
export default function YardScoreDialog({ days, limit, onClose, recentLabel, region, row, scores }) {
    return (
        <Dialog
            bodyLabel="Yard efficiency by day"
            eyebrow={`Plant ${row.code}, ranked ${row.rank}`}
            onClose={onClose}
            size="lg"
            title={row.name}
        >
            <div className="flex flex-col gap-4">
                <StatGroup>
                    <Stat
                        label="Score"
                        value={`${row.score}%`}
                        valueColor={bandColor(row.band)}
                        hint={`region ${region}%`}
                    />
                    <Stat
                        label={`Over ${limit} Minutes`}
                        value={fmtInt(row.over)}
                        hint={`of ${fmtInt(row.visits)} ${row.visits === 1 ? 'visit' : 'visits'}`}
                    />
                    <Stat
                        label="Average Yard Time"
                        value={yardMinutes(row.average)}
                        hint={`longest ${yardMinutes(row.longest)}`}
                    />
                    <Stat label="Time Lost" value={yardHours(row.overMinutes)} hint={`past ${limit} minutes`} />
                </StatGroup>
                {days.length > 0 && (
                    <div className="flex flex-col gap-2">
                        <h3 className="m-0 font-heading text-[15px] font-semibold text-text-primary">
                            Visits Under {limit} Minutes by Day
                        </h3>
                        <p className="m-0 text-[12px] text-text-secondary">
                            Over the {recentLabel}. The line is the region at {region}%.
                        </p>
                        {[...days].reverse().map((day) => {
                            const entry = scores?.get(day)
                            return (
                                <div
                                    key={day}
                                    className="grid grid-cols-[52px_minmax(0,1fr)_40px_72px] items-center gap-2 text-[13px] tabular-nums"
                                >
                                    <span className="text-text-secondary">{dayLabel(day)}</span>
                                    <span className="relative h-4 bg-bg-tertiary">
                                        {entry && (
                                            <span
                                                className="absolute inset-y-0 left-0"
                                                style={{
                                                    background: dayColor(entry.score, region),
                                                    width: `${entry.score}%`
                                                }}
                                            />
                                        )}
                                        <span
                                            className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-text-primary"
                                            style={{ left: `${region}%` }}
                                        />
                                    </span>
                                    <span className="text-right font-medium text-text-primary">
                                        {entry ? `${entry.score}%` : '\u2013'}
                                    </span>
                                    <span className="text-right text-text-secondary">
                                        {entry
                                            ? `${fmtInt(entry.visits)} ${entry.visits === 1 ? 'visit' : 'visits'}`
                                            : 'No visits'}
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </Dialog>
    )
}
