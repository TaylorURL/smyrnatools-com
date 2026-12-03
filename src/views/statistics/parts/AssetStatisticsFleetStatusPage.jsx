import React from 'react'

import { AssetWatchlistTable } from '../../../app/components/assets/statistics/AssetStatisticsTables'
import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import { DEFAULT_ACCENT_COLOR } from '../../../constants/themes/ThemeConstants'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { CategoricalBarChart, StatusPieChart } from './AssetStatisticsCharts'

/**
 * Fleet Status — status mix, time-in-status histogram, and the longest-held
 * status watchlist.
 *
 * The mix splits In-Shop into its sub-statuses (Down In Yard, Waiting For
 * Shop, and the rest) so shop time is visible where it is actually spent,
 * and it covers operational assets only — the Retired tile above it is the
 * one place retired assets are counted.
 */
export function AssetStatisticsFleetStatusPage({ accentColor, onSelectAsset, stats }) {
    const accent = accentColor || DEFAULT_ACCENT_COLOR
    const { longestInStatus, statusDistribution, summary, tenureBuckets } = stats

    return (
        <div className="flex flex-col gap-4">
            <StatGroup columns={4}>
                <Stat label="Active" value={fmtInt(summary.activeCount)} hint="ready to roll" />
                <Stat label="Spare" value={fmtInt(summary.spareCount)} hint="parked + available" />
                <Stat label="In Shop" value={fmtInt(summary.shopCount)} hint="not in production" />
                <Stat label="Retired" value={fmtInt(summary.retiredCount)} hint="out of fleet" />
            </StatGroup>

            <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
                <Panel title="Status Mix" innerClassName="p-3">
                    <StatusPieChart data={statusDistribution} />
                </Panel>
                <Panel title="Days in Current Status" innerClassName="p-3">
                    <CategoricalBarChart accent={accent} data={tenureBuckets} />
                    <div className="mt-2 text-[11px] text-text-tertiary">
                        Tenure measured from <span className="font-semibold">statusChangedAt</span> (falls back to
                        createdAt). Useful for spotting shop tails or spares that have been parked too long.
                    </div>
                </Panel>
            </div>

            <Panel
                title="Longest in Current Status"
                innerClassName="p-0"
                right={
                    <span className="text-[11px] text-text-tertiary">{`Showing ${longestInStatus.length} assets`}</span>
                }
            >
                <AssetWatchlistTable
                    headerLabel="Days in status"
                    onSelect={onSelectAsset}
                    rows={longestInStatus}
                    valueAccessor={(row) => row.days}
                    valueFormatter={(value) => `${fmtInt(value)}d`}
                />
            </Panel>
        </div>
    )
}

export default AssetStatisticsFleetStatusPage
