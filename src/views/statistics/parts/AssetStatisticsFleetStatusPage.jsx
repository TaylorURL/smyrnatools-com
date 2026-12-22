import React from 'react'

import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { AssetWatchlistTable } from './AssetWatchlistTable'
import { CategoricalBarChart } from './CategoricalBarChart'
import { ChartNote, ListPanel, PanelRow } from './StatisticsPanels'
import { StatusPieChart } from './StatusPieChart'

/** Fleet Status: status mix (In Shop split by sub-status), time in status, and the longest held.
 *  Retired assets count only in the Retired tile. */
export function AssetStatisticsFleetStatusPage({ onSelectAsset, stats }) {
    const { longestInStatus, statusDistribution, summary, tenureBuckets } = stats

    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat label="Active" value={fmtInt(summary.activeCount)} hint="ready to roll" />
                <Stat label="Spare" value={fmtInt(summary.spareCount)} hint="parked + available" />
                <Stat label="In Shop" value={fmtInt(summary.shopCount)} hint="not in production" />
                <Stat label="Retired" value={fmtInt(summary.retiredCount)} hint="out of fleet" />
            </StatGroup>

            <PanelRow>
                <Panel title="Status Mix">
                    <StatusPieChart data={statusDistribution} />
                </Panel>
                <Panel title="Days in Current Status">
                    <CategoricalBarChart data={tenureBuckets} />
                    <ChartNote>
                        Tenure measured from <span className="font-semibold">statusChangedAt</span> (falls back to
                        createdAt). Useful for spotting shop tails or spares that have been parked too long.
                    </ChartNote>
                </Panel>
            </PanelRow>

            <ListPanel title="Longest in Current Status" note={`Showing ${longestInStatus.length} assets`}>
                <AssetWatchlistTable
                    headerLabel="Days in status"
                    onSelect={onSelectAsset}
                    rows={longestInStatus}
                    valueAccessor={(row) => row.days}
                    valueFormatter={(value) => `${fmtInt(value)}d`}
                />
            </ListPanel>
        </div>
    )
}

export default AssetStatisticsFleetStatusPage
