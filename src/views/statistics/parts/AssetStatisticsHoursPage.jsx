import React from 'react'

import EmptyState from '../../../components/layout/EmptyState'
import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtFloat, fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { AssetStatisticsEmpty } from './AssetStatisticsEmpty'
import { AssetWatchlistTable } from './AssetWatchlistTable'
import { CategoricalBarChart } from './CategoricalBarChart'
import { BarList, ChartNote, ListPanel, PanelRow } from './StatisticsPanels'

/** Hours, for types with `verification.hasHours`: totals, per plant, most hours and hours per year.
 *  Averages use only assets with hours entered; a tile shows how many are missing. */
export function AssetStatisticsHoursPage({ onSelectAsset, stats }) {
    const { hoursStats } = stats
    const {
        avgHours,
        avgHoursPerYear,
        hoursByPlant,
        hoursDistribution,
        hoursPerYearTopList,
        hoursRecorded,
        hoursTotal,
        hoursUnrecorded,
        medianHours,
        topByHours
    } = hoursStats

    if (hoursRecorded === 0) {
        return (
            <div className="flex flex-col gap-4">
                <StatGroup>
                    <Stat label="Hours recorded" value="0" hint="no hours data yet" />
                    <Stat label="Avg hours" value="—" hint="—" />
                    <Stat label="Median hours" value="—" hint="—" />
                    <Stat label="Missing data" value={fmtInt(hoursUnrecorded)} hint="assets with no hours" />
                </StatGroup>
                <Panel>
                    <EmptyState icon="fa-circle-info" title="No hours data in scope">
                        Add hours readings on individual asset detail views to start populating this page.
                    </EmptyState>
                </Panel>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat
                    label="Fleet hours"
                    value={fmtInt(Math.round(hoursTotal))}
                    hint={`${fmtInt(hoursRecorded)} assets reporting`}
                />
                <Stat
                    label="Avg hours"
                    value={avgHours != null ? `${fmtInt(Math.round(avgHours))}h` : '—'}
                    hint={medianHours != null ? `median ${fmtInt(Math.round(medianHours))}h` : 'no median'}
                />
                <Stat
                    label="Avg / year"
                    value={avgHoursPerYear != null ? `${fmtInt(Math.round(avgHoursPerYear))}h` : '—'}
                    hint="hours ÷ age, recorded"
                />
                <Stat label="Missing data" value={fmtInt(hoursUnrecorded)} hint="assets with no hours" />
            </StatGroup>

            <PanelRow>
                <Panel title="Hours Distribution">
                    <CategoricalBarChart data={hoursDistribution} />
                    <ChartNote>
                        Buckets are narrow at the front, where new arrivals and stale telemetry sit, and wider at the
                        tail, where replacement candidates sit.
                    </ChartNote>
                </Panel>
                <Panel title="Average Hours by Plant">
                    {hoursByPlant.length === 0 ? (
                        <AssetStatisticsEmpty message="No hours recorded against any plant." />
                    ) : (
                        // Sorted highest first.
                        <BarList
                            max={hoursByPlant[0].avg}
                            rows={hoursByPlant.map((row) => ({
                                code: row.code,
                                count: row.avg,
                                name: row.name,
                                note: `${row.samples} rec`,
                                value: `${fmtInt(Math.round(row.avg))}h`
                            }))}
                        />
                    )}
                </Panel>
            </PanelRow>

            <ListPanel title="Highest-Hour Assets" note={`Top ${topByHours.length}`}>
                <AssetWatchlistTable
                    headerLabel="Hours"
                    onSelect={onSelectAsset}
                    rows={topByHours}
                    valueAccessor={(row) => row.hours}
                    valueFormatter={(value, row) =>
                        row.age != null
                            ? `${fmtInt(Math.round(value))}h · ${row.age}yr`
                            : `${fmtInt(Math.round(value))}h`
                    }
                />
            </ListPanel>

            <ListPanel title="Hardest-Working Fleet (Hours per Year)" note={`Top ${hoursPerYearTopList.length}`}>
                <AssetWatchlistTable
                    headerLabel="Hrs / yr"
                    onSelect={onSelectAsset}
                    rows={hoursPerYearTopList}
                    valueAccessor={(row) => row.hoursPerYear}
                    valueFormatter={(value, row) =>
                        `${fmtFloat(value, 0)}h/yr · ${fmtInt(Math.round(row.hours))}h total`
                    }
                />
            </ListPanel>
        </div>
    )
}

export default AssetStatisticsHoursPage
