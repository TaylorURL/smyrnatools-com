/* eslint-disable react/forbid-dom-props */
import React, { useMemo, useState } from 'react'

import { operatorCount, REGULAR_DAYS } from '../../../utils/dispatch/DispatchStaffingUtility'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { AssetStatisticsEmpty } from './AssetStatisticsEmpty'
import StaffingDialog from './StaffingDialog'
import { OFTEN_LINE, ShortTrack, STAFFING_BANDS, staffingBand, StaffingDayBars } from './StaffingMarks'
import { ChartNote, ListPanel } from './StatisticsPanels'

/** Days in each row's small bars; the dialog has the rest. */
const RECENT_DAYS = 7
/** The heading and every row share these, so the columns and the line run straight down. */
const COLUMNS =
    'md:grid-cols-[minmax(110px,1.1fr)_minmax(120px,2fr)_56px_72px] xl:grid-cols-[minmax(170px,1.3fr)_minmax(130px,3fr)_56px_64px_64px_88px_76px_112px]'

function Heading() {
    return (
        <div
            className={`hidden items-end gap-x-4 bg-bg-tertiary px-4 py-2 text-xs font-medium text-text-secondary md:grid ${COLUMNS}`}
        >
            <span>Plant</span>
            <span className="relative h-4">
                <span
                    className="absolute whitespace-nowrap text-text-primary"
                    style={{ left: `${OFTEN_LINE}%`, transform: `translateX(-${OFTEN_LINE}%)` }}
                >
                    A Third of Days
                </span>
                <span className="absolute right-0">100%</span>
            </span>
            <span className="text-right" title="The share of days run that needed more operators than the plant has.">
                Short
            </span>
            <span className="text-right" title="Days short, out of the days the plant ran.">
                Days
            </span>
            <span className="hidden text-right xl:block" title="How many more operators it usually needed when short.">
                Short By
            </span>
            <span
                className="hidden text-right xl:block"
                title="Operators needed on an average day, against the plant's own active mixer operators."
            >
                Needed / Own
            </span>
            <span className="hidden text-right xl:block" title="Days it used two or more operators over the need.">
                Overstaffed
            </span>
            <span className="hidden xl:block" title={`Operators needed on each of the last ${RECENT_DAYS} days run.`}>
                By Day
            </span>
        </div>
    )
}

function PlantRow({ days, onOpen, row }) {
    const byDay = new Map(row.recentDays.map((entry) => [entry.day, entry]))
    return (
        <button
            type="button"
            onClick={onOpen}
            className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-x-0 border-b-0 border-t border-solid border-border-light bg-transparent px-4 py-2 text-left transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none md:min-h-11 md:py-0 ${COLUMNS}`}
        >
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 md:py-1">
                <span className="font-mono text-[12px] text-text-secondary">{row.code}</span>
                <span className="font-heading text-[15px] font-semibold leading-tight text-text-primary">
                    {row.name}
                </span>
                {row.recentDays.length < REGULAR_DAYS && (
                    <span className="whitespace-nowrap rounded-[3px] bg-bg-tertiary px-1 text-[12px] text-text-secondary">
                        Few Days
                    </span>
                )}
            </span>
            <span className="self-stretch max-md:order-last max-md:col-span-2">
                <ShortTrack band={row.band} share={row.shortShare} />
            </span>
            <span
                className="text-right font-heading text-[20px] font-semibold leading-none tabular-nums"
                style={{ color: staffingBand(row.band).color }}
            >
                {row.shortShare}%
            </span>
            <span className="hidden text-right text-[13px] tabular-nums text-text-primary md:block">
                {fmtInt(row.shortDays)} of {fmtInt(row.daysRun)}
            </span>
            <span className="hidden text-right text-[13px] tabular-nums text-text-primary xl:block">
                {row.shortBy === null ? '\u2013' : operatorCount(row.shortBy)}
            </span>
            <span className="hidden text-right text-[13px] tabular-nums text-text-primary xl:block">
                {row.needed.toFixed(1)} / {fmtInt(row.own)}
            </span>
            <span className="hidden text-right text-[13px] tabular-nums text-text-primary xl:block">
                {fmtInt(row.extraDays)} {row.extraDays === 1 ? 'day' : 'days'}
            </span>
            <span className="hidden xl:block">
                <StaffingDayBars byDay={byDay} days={days} />
            </span>
        </button>
    )
}

/** Operator Staffing: every plant on one scale by how often it needed more operators than it has, most often first.
 *  A plant opens to its operators needed by day. */
export function DispatchStatisticsStaffingPage({ selectedPlant, staffing, staffingWindow }) {
    const [openCode, setOpenCode] = useState(null)
    const { failed, rows, standings } = staffing
    const { cutShort, hasHistory, historyLabel, recentLabel } = staffingWindow
    const days = useMemo(
        () => [...new Set(rows.flatMap((row) => row.recentDays.map(({ day }) => day)))].sort().slice(-RECENT_DAYS),
        [rows]
    )
    if (failed) return <AssetStatisticsEmpty message="Staffing figures could not be loaded." />
    if (!hasHistory) return <AssetStatisticsEmpty message={`No staffing history before ${historyLabel}.`} />
    const inView = (row) => !selectedPlant || row.code === selectedPlant
    const shown = standings.filter(inView)
    const idle = rows.filter((row) => !row.daysRun && inView(row))
    const open = standings.find((row) => row.code === openCode)
    return (
        <>
            <p className="m-0 rounded-card border border-border-light bg-bg-primary px-4 py-3 text-[13px] text-text-secondary">
                <span className="font-medium text-text-primary">These are estimates.</span> Nothing records who worked
                each day, so every truck that loaded counts as one operator. A plant&apos;s own operators are
                today&apos;s active list and leave out days off.
            </p>
            <ListPanel title="Plant Standings" note="Days short on operators, most often first">
                {shown.length ? <Heading /> : <AssetStatisticsEmpty message="No loads in this period." />}
                {STAFFING_BANDS.map(({ color, id, label }) => {
                    const plants = shown.filter((row) => row.band === id)
                    if (!plants.length) return null
                    return (
                        <section key={id} aria-label={label}>
                            <h3 className="m-0 flex items-center gap-2 border-t border-border-light bg-bg-secondary px-4 py-2 text-[13px] font-medium text-text-primary">
                                <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                                {label}
                                <span className="font-normal text-text-secondary">
                                    {plants.length} {plants.length === 1 ? 'plant' : 'plants'}
                                </span>
                            </h3>
                            {plants.map((row) => (
                                <PlantRow key={row.code} days={days} onOpen={() => setOpenCode(row.code)} row={row} />
                            ))}
                        </section>
                    )
                })}
                {(shown.length > 0 || idle.length > 0) && (
                    <div className="border-t border-border-light px-4 pb-3 pt-1">
                        {shown.length > 0 && (
                            <ChartNote>
                                A day is short when the plant needed more operators than it has. By Day is red when
                                short, yellow when overstaffed and green when just enough.
                            </ChartNote>
                        )}
                        {cutShort && <ChartNote>Staffing history starts {historyLabel}.</ChartNote>}
                        {idle.length > 0 && (
                            <ChartNote>
                                No loads in this period: {idle.map((row) => `${row.code} ${row.name}`).join(', ')}.
                            </ChartNote>
                        )}
                    </div>
                )}
            </ListPanel>
            {open && <StaffingDialog onClose={() => setOpenCode(null)} recentLabel={recentLabel} row={open} />}
        </>
    )
}
