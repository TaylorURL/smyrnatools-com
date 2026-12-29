/* eslint-disable react/forbid-dom-props */
import React from 'react'

import Dialog from '../../../components/dialogs/Dialog'
import { Stat, StatGroup } from '../../../components/layout/Panel'
import { dayLabel } from '../../../utils/dispatch/DispatchPeriodUtility'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { dayResult, staffingBand } from './StaffingMarks'

/** One plant's staffing for the period, then the operators it needed on each of the 30 days before its end that it ran. */
export default function StaffingDialog({ onClose, recentLabel, row }) {
    const days = [...row.recentDays].sort((a, b) => b.day.localeCompare(a.day))
    const most = Math.max(row.own, ...days.map((day) => Math.max(day.needed, day.used)))
    return (
        <Dialog
            bodyLabel="Operator staffing by day"
            eyebrow={`Plant ${row.code}, estimates`}
            onClose={onClose}
            size="lg"
            title={row.name}
        >
            <div className="flex flex-col gap-4">
                <StatGroup>
                    <Stat
                        label="Days Short"
                        value={fmtInt(row.shortDays)}
                        valueColor={staffingBand(row.band).color}
                        hint={`of ${fmtInt(row.daysRun)} run`}
                    />
                    <Stat label="Days Overstaffed" value={fmtInt(row.extraDays)} hint="2 or more over the need" />
                    <Stat
                        label="Needed per Day"
                        value={row.needed.toFixed(1)}
                        hint={`${row.used.toFixed(1)} used, ${fmtInt(row.own)} of its own`}
                    />
                    <Stat
                        label="Yards per Operator"
                        value={row.yardsPerOperator === null ? '\u2013' : row.yardsPerOperator.toFixed(1)}
                        hint={row.yardsPerOperator === null ? 'no yards saved yet' : 'per day'}
                    />
                </StatGroup>
                <div className="flex flex-col gap-2">
                    <h3 className="m-0 font-heading text-[15px] font-semibold text-text-primary">
                        Operators Needed by Day
                    </h3>
                    <p className="m-0 text-[12px] text-text-secondary">
                        Over the {recentLabel}. The line is the plant&apos;s own {fmtInt(row.own)}{' '}
                        {row.own === 1 ? 'operator' : 'operators'}.
                    </p>
                    {days.map((day) => {
                        const { color, text } = dayResult(day)
                        return (
                            <div
                                key={day.day}
                                className="grid grid-cols-[52px_minmax(0,1fr)_24px_84px] items-center gap-2 text-[13px] tabular-nums"
                            >
                                <span className="text-text-secondary">{dayLabel(day.day)}</span>
                                <span
                                    className="relative h-4 bg-bg-tertiary"
                                    title={`${day.loads} loads, ${day.used} used, ${day.needed} needed`}
                                >
                                    <span
                                        className="absolute inset-y-0 left-0"
                                        style={{ background: color, width: `${(day.needed / most) * 100}%` }}
                                    />
                                    <span
                                        className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-text-primary"
                                        style={{ left: `${(day.own / most) * 100}%` }}
                                    />
                                </span>
                                <span className="text-right font-medium text-text-primary">{day.needed}</span>
                                <span className="text-right text-text-secondary">{text}</span>
                            </div>
                        )
                    })}
                </div>
            </div>
        </Dialog>
    )
}
