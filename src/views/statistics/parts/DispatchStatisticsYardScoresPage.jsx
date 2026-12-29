/* eslint-disable react/forbid-dom-props */
import React, { useState } from 'react'

import { FEW_VISITS, NEAR_POINTS, yardHours } from '../../../utils/dispatch/DispatchScoreUtility'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { AssetStatisticsEmpty } from './AssetStatisticsEmpty'
import { ChartNote, ListPanel } from './StatisticsPanels'
import YardScoreDialog from './YardScoreDialog'
import { bandColor, DayBars, ScoreTrack, YARD_BANDS } from './YardScoreMarks'

/** Days in each row's small bars; the dialog has the rest. */
const RECENT_DAYS = 7
/** The heading and every row share these, so the columns and the region's line run straight down. Days show only
 *  once they could be read. */
const COLUMNS = 'md:grid-cols-[24px_minmax(110px,1.1fr)_minmax(120px,2fr)_52px_72px]'
const WIDE = 'xl:grid-cols-[24px_minmax(180px,1.3fr)_minmax(180px,3fr)_56px_76px_84px_64px]'
const WIDE_WITH_DAYS = 'xl:grid-cols-[24px_minmax(180px,1.3fr)_minmax(140px,3fr)_56px_76px_84px_64px_112px]'

function gapText(gap) {
    return gap === 0 ? 'Even' : `${Math.abs(gap)} ${gap > 0 ? 'Above' : 'Below'}`
}

function Heading({ columns, hasDays, limit, region }) {
    return (
        <div
            className={`hidden gap-x-4 bg-bg-tertiary px-4 py-2 text-xs font-medium text-text-secondary md:grid ${columns}`}
        >
            <span aria-hidden="true" />
            <span>Plant</span>
            <span className="relative h-4">
                {region > 20 && <span className="absolute left-0">0%</span>}
                <span
                    className="absolute whitespace-nowrap text-text-primary"
                    style={{ left: `${region}%`, transform: `translateX(-${region}%)` }}
                >
                    Region {region}%
                </span>
                {region < 70 && <span className="absolute right-0">100%</span>}
            </span>
            <span className="text-right" title={`The share of yard visits that ended in under ${limit} minutes.`}>
                Score
            </span>
            <span className="text-right" title="Points above or below the region's score.">
                Vs Region
            </span>
            <span className="hidden text-right xl:block" title={`Yard visits that ran past ${limit} minutes.`}>
                Over Limit
            </span>
            <span className="hidden text-right xl:block" title={`Time past ${limit} minutes, all visits added up.`}>
                Time Lost
            </span>
            {hasDays && (
                <span className="hidden xl:block" title={`The score on each of the last ${RECENT_DAYS} days run.`}>
                    By Day
                </span>
            )}
        </div>
    )
}

function PlantRow({ columns, days, onOpen, region, row, scores }) {
    return (
        <button
            type="button"
            onClick={onOpen}
            className={`grid w-full cursor-pointer grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-x-0 border-b-0 border-t border-solid border-border-light bg-transparent px-4 py-2 text-left transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none md:min-h-11 md:py-0 ${columns}`}
        >
            <span className="font-mono text-[13px] tabular-nums text-text-secondary">{row.rank}</span>
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 md:py-1">
                <span className="font-mono text-[12px] text-text-secondary">{row.code}</span>
                <span className="font-heading text-[15px] font-semibold leading-tight text-text-primary">
                    {row.name}
                </span>
                {row.visits < FEW_VISITS && (
                    <span className="whitespace-nowrap rounded-[3px] bg-bg-tertiary px-1 text-[12px] text-text-secondary">
                        Few Visits
                    </span>
                )}
            </span>
            <span className="self-stretch max-md:order-last max-md:col-span-3">
                <ScoreTrack band={row.band} region={region} score={row.score} />
            </span>
            <span
                className="text-right font-heading text-[20px] font-semibold leading-none tabular-nums"
                style={{ color: bandColor(row.band) }}
            >
                {row.score}%
            </span>
            <span className="hidden text-right text-[13px] tabular-nums text-text-secondary md:block">
                {gapText(row.gap)}
            </span>
            <span className="hidden text-right text-[13px] tabular-nums text-text-primary xl:block">
                {fmtInt(row.over)} of {fmtInt(row.visits)}
            </span>
            <span className="hidden text-right text-[13px] tabular-nums text-text-primary xl:block">
                {yardHours(row.overMinutes)}
            </span>
            {days.length > 0 && (
                <span className="hidden xl:block">
                    <DayBars days={days} region={region} scores={scores} />
                </span>
            )}
        </button>
    )
}

/** Yard Efficiency: every plant on one scale, best first, measured from the region's score. Of every visit on a yard
 *  clock, a score is the share that left within `limit` minutes. A plant opens to its figures by day. */
export function DispatchStatisticsYardScoresPage({
    failed,
    limit,
    rows,
    scoreDays,
    selectedPlant,
    standings,
    summary,
    yardWindow
}) {
    const [openCode, setOpenCode] = useState(null)
    const { byPlant, days } = scoreDays
    const { cutShort, hasHistory, historyLabel, recentLabel } = yardWindow
    if (failed) return <AssetStatisticsEmpty message="Yard figures could not be loaded." />
    if (!hasHistory) return <AssetStatisticsEmpty message={`No yard history before ${historyLabel}.`} />
    const region = summary.score
    const inView = (row) => !selectedPlant || row.code === selectedPlant
    const shown = standings.filter(inView)
    const idle = rows.filter((row) => !row.rank && inView(row))
    const open = standings.find((row) => row.code === openCode)
    const columns = `${COLUMNS} ${days.length ? WIDE_WITH_DAYS : WIDE}`
    return (
        <>
            <ListPanel title="Plant Standings" note={`Visits under ${limit} minutes, best first`}>
                {shown.length ? (
                    <Heading columns={columns} hasDays={days.length > 0} limit={limit} region={region} />
                ) : (
                    <AssetStatisticsEmpty message="No yard visits in this period." />
                )}
                {YARD_BANDS.map(({ color, id, label }) => {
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
                                <PlantRow
                                    key={row.code}
                                    columns={columns}
                                    days={days.slice(-RECENT_DAYS)}
                                    onOpen={() => setOpenCode(row.code)}
                                    region={region}
                                    row={row}
                                    scores={byPlant.get(row.code)}
                                />
                            ))}
                        </section>
                    )
                })}
                {(shown.length > 0 || idle.length > 0) && (
                    <div className="border-t border-border-light px-4 pb-3 pt-1">
                        {shown.length > 0 && (
                            <ChartNote>
                                The line is the score for all plants combined. A plant less than {NEAR_POINTS} points
                                from it is near the region.
                            </ChartNote>
                        )}
                        {cutShort && <ChartNote>Yard history starts {historyLabel}.</ChartNote>}
                        {idle.length > 0 && (
                            <ChartNote>
                                No yard visits in this period: {idle.map((row) => `${row.code} ${row.name}`).join(', ')}
                                .
                            </ChartNote>
                        )}
                    </div>
                )}
            </ListPanel>
            {open && (
                <YardScoreDialog
                    days={days}
                    limit={limit}
                    onClose={() => setOpenCode(null)}
                    recentLabel={recentLabel}
                    region={region}
                    row={open}
                    scores={byPlant.get(open.code)}
                />
            )}
        </>
    )
}
