import React from 'react'

import { STATISTICS_PERIODS } from '../../hooks/statistics/useStatisticsPeriod'
import { formatPeriodLabel, shiftAnchor } from '../../utils/plans/PlanStatisticsUtility'
import { getTodayDate } from '../../utils/plans/PlanUtility'
import Switcher from '../layout/Switcher'

const PERIOD_OPTIONS = STATISTICS_PERIODS.map(({ id, label }) => ({ label, value: id }))

/** Calendar nav arrows + label + Today shortcut, or a date-range picker
 *  when the period is Custom. Hidden entirely for `allTime`. */
function PeriodNavigator({ anchor, customEnd, customStart, period, range, setAnchor, setCustomEnd, setCustomStart }) {
    if (period === 'allTime') return null
    if (period === 'custom') {
        const dateInputClass =
            'h-9 rounded-[4px] px-2 text-[13px] bg-bg-primary border border-border-medium text-text-primary ' +
            'transition-colors duration-150 ' +
            'focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent'
        return (
            <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                    type="date"
                    aria-label="Custom range start"
                    value={customStart}
                    max={customEnd}
                    onChange={(event) => setCustomStart(event.target.value)}
                    className={dateInputClass}
                />
                <span className="text-text-secondary">to</span>
                <input
                    type="date"
                    aria-label="Custom range end"
                    value={customEnd}
                    min={customStart}
                    onChange={(event) => setCustomEnd(event.target.value)}
                    className={dateInputClass}
                />
            </div>
        )
    }
    const periodLabel = formatPeriodLabel(period, range)
    return (
        <div className="relative inline-flex h-9 items-center divide-x divide-border-medium overflow-hidden rounded-[4px] bg-bg-primary after:pointer-events-none after:absolute after:inset-0 after:rounded-[4px] after:border after:border-border-medium after:content-['']">
            <button
                type="button"
                onClick={() => setAnchor(shiftAnchor(anchor, period, -1))}
                aria-label="Previous Period"
                title="Previous Period"
                className="relative h-full w-9 border-y-0 bg-transparent cursor-pointer text-text-secondary hover:text-text-primary hover:bg-bg-hover transition-colors duration-150 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none"
            >
                <i className="fas fa-chevron-left text-[12px]" aria-hidden="true" />
            </button>
            <span className="flex h-full min-w-[120px] items-center justify-center px-1 text-[13px] font-medium text-text-primary tabular-nums">
                {periodLabel}
            </span>
            <button
                type="button"
                onClick={() => setAnchor(shiftAnchor(anchor, period, 1))}
                aria-label="Next Period"
                title="Next Period"
                className="relative h-full w-9 border-y-0 bg-transparent cursor-pointer text-text-secondary hover:text-text-primary hover:bg-bg-hover transition-colors duration-150 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none"
            >
                <i className="fas fa-chevron-right text-[12px]" aria-hidden="true" />
            </button>
            <button
                type="button"
                onClick={() => setAnchor(getTodayDate())}
                className="relative h-full border-y-0 bg-transparent cursor-pointer px-3 text-[13px] text-text-primary transition-colors duration-150 hover:bg-bg-hover focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none"
            >
                Today
            </button>
        </div>
    )
}

/** Period picker and back/forward arrows for every statistics page. The caller holds the period
 *  with `useStatisticsPeriod`. */
export function StatisticsTimeRange({
    anchor,
    customEnd,
    customStart,
    period,
    range,
    setAnchor,
    setCustomEnd,
    setCustomStart,
    setPeriod
}) {
    return (
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 max-md:w-full">
            {/* On a phone the seven periods share the width, and scroll where even that is too little. */}
            <div className="max-w-full overflow-x-auto [scrollbar-width:none] max-md:w-full">
                <div className="w-max max-md:min-w-full max-md:[&>div]:w-full max-md:[&_button]:flex-auto max-md:[&_button]:px-1">
                    <Switcher
                        ariaLabel="Statistics time period"
                        onChange={setPeriod}
                        options={PERIOD_OPTIONS}
                        value={period}
                    />
                </div>
            </div>
            <PeriodNavigator
                anchor={anchor}
                customEnd={customEnd}
                customStart={customStart}
                period={period}
                range={range}
                setAnchor={setAnchor}
                setCustomEnd={setCustomEnd}
                setCustomStart={setCustomStart}
            />
        </div>
    )
}

export default StatisticsTimeRange
