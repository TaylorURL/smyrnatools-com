import React from 'react'

import { Panel } from '../../../components/layout/Panel'
import { operatorCount } from '../../../utils/dispatch/DispatchStaffingUtility'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { AssetStatisticsEmpty } from './AssetStatisticsEmpty'
import { BarList, ChartNote, PLANT_COLUMN, TablePanel } from './StatisticsPanels'

const NONE = '\u2013'
const perDay = (value) => (value === null ? NONE : value.toFixed(1))
const danger = (value, shown) => <span className={value ? 'font-medium text-status-danger' : ''}>{shown}</span>

const PLANT_COLUMNS = [
    PLANT_COLUMN,
    { kind: 'number', label: 'Days Run', title: 'Days the plant loaded.', value: (row) => fmtInt(row.daysRun) },
    { kind: 'number', label: 'Loads', title: 'Loads the plant loaded.', value: (row) => fmtInt(row.loads) },
    {
        kind: 'number',
        label: 'Yards per Operator',
        title: 'Yards loaded per operator per day, on the days yards were saved.',
        value: (row) => perDay(row.yardsPerOperator)
    },
    {
        kind: 'number',
        label: 'Used per Day',
        title: 'Trucks that loaded at the plant on an average day, one operator each.',
        value: (row) => perDay(row.used)
    },
    {
        kind: 'number',
        label: 'Needed per Day',
        title: 'The most trucks tied up at once on an average day.',
        value: (row) => perDay(row.needed)
    },
    {
        kind: 'quiet',
        label: 'Own Operators',
        title: "The plant's active mixer operators today.",
        value: (row) => row.own ?? NONE
    },
    {
        kind: 'number',
        label: 'Days Overstaffed',
        title: 'Days it used two or more operators over what it needed.',
        value: (row) => fmtInt(row.extraDays)
    },
    {
        kind: 'total',
        label: 'Days Short',
        title: 'Days it needed more operators than it has of its own.',
        value: (row) => danger(row.shortDays, fmtInt(row.shortDays))
    }
]

const DAY_COLUMNS = [
    { firstWidth: 'min-w-24', label: 'Day', value: ({ day }) => dayLabel(day) },
    { kind: 'number', label: 'Loads', value: (row) => fmtInt(row.loads) },
    { kind: 'number', label: 'Yards', value: (row) => (row.yards === null ? NONE : fmtInt(row.yards)) },
    { kind: 'number', label: 'Used', value: (row) => fmtInt(row.used) },
    { kind: 'number', label: 'Needed', value: (row) => fmtInt(row.needed) },
    { kind: 'quiet', label: 'Own Operators', value: (row) => fmtInt(row.own) },
    { kind: 'number', label: 'Extra', value: (row) => (row.extra ? fmtInt(row.extra) : NONE) },
    { kind: 'total', label: 'Short', value: (row) => danger(row.short, row.short ? fmtInt(row.short) : NONE) }
]

/** "Mon, Dec 28" for "2026-12-28", whatever time zone the browser is in. */
function dayLabel(day) {
    return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
        weekday: 'short'
    })
}

/** Operator Staffing: which plants regularly need more operators than they have, then a scorecard in plant order,
 *  and one plant's days when it is the only one in view. */
export function DispatchStatisticsStaffingPage({ staffing }) {
    const { failed, rows } = staffing
    const short = rows
        .filter((row) => row.regularlyShort)
        .sort((a, b) => b.shortBy - a.shortBy || b.trend.shortDays - a.trend.shortDays)
    const days = rows.length === 1 ? [...rows[0].days].sort((a, b) => b.day.localeCompare(a.day)) : null
    if (failed) return <AssetStatisticsEmpty message="Staffing figures could not be loaded." />
    return (
        <div className="flex flex-col gap-4">
            <p className="m-0 rounded-card border border-border-light bg-bg-primary px-4 py-3 text-[13px] text-text-secondary">
                <span className="font-medium text-text-primary">These are estimates.</span> Nothing records who worked
                each day, so every truck that loaded counts as one operator. Own Operators is today&apos;s active list
                and leaves out days off.
            </p>
            <Panel
                title="Regularly Short on Operators"
                right={
                    <span className="text-[12px] text-text-secondary">
                        Last 30 days, with days short out of days run
                    </span>
                }
            >
                {short.length ? (
                    <>
                        <BarList
                            max={Math.max(...short.map((row) => row.shortBy))}
                            rows={short.map(({ code, name, shortBy, trend }) => ({
                                code,
                                count: shortBy,
                                name: name === code ? '' : name,
                                note: `${trend.shortDays}/${trend.daysRun}`,
                                value: operatorCount(shortBy)
                            }))}
                        />
                        <ChartNote>
                            How many more operators the plant usually needed on its short days. A plant is listed once
                            it was short on a third of the days it ran, over at least 10 days.
                        </ChartNote>
                    </>
                ) : (
                    <AssetStatisticsEmpty message="No plant is regularly short." />
                )}
            </Panel>
            {days && (
                <TablePanel
                    title="Day by Day"
                    note={`${days.length} ${days.length === 1 ? 'day' : 'days'} run`}
                    columns={DAY_COLUMNS}
                    empty="No loads in this period."
                    fitsFrom={896}
                    rows={days.map((row) => ({ ...row, id: row.day }))}
                />
            )}
            <TablePanel
                title="Per-Plant Staffing"
                note={`Showing ${rows.length} ${rows.length === 1 ? 'plant' : 'plants'}`}
                columns={PLANT_COLUMNS}
                empty="No plants in scope."
                fitsFrom={896}
                rows={rows}
            />
        </div>
    )
}
