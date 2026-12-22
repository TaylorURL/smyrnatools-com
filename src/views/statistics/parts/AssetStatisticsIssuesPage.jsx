import React, { useMemo } from 'react'

import { Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { AssetWatchlistTable } from './AssetWatchlistTable'
import { ListPanel, PLANT_COLUMN, TablePanel } from './StatisticsPanels'

const PLANT_ISSUE_COLUMNS = [
    PLANT_COLUMN,
    { kind: 'total', label: 'Open Issues', value: (row) => fmtInt(row.openIssues) },
    { kind: 'quiet', label: 'Fleet', value: (row) => fmtInt(row.total) }
]

/** Open issues per asset and per plant, from the `openIssuesCount` that `useAssetData` adds. */
export function AssetStatisticsIssuesPage({ onSelectAsset, stats }) {
    const { perPlant, summary, topIssueAssets } = stats

    const plantsWithIssues = useMemo(
        () => perPlant.filter((row) => row.openIssues > 0).sort((a, b) => b.openIssues - a.openIssues),
        [perPlant]
    )
    const avgIssuesPerAsset = summary.assetsWithOpenIssues > 0 ? summary.openIssues / summary.assetsWithOpenIssues : 0

    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat label="Open issues" value={fmtInt(summary.openIssues)} hint="across all in-scope assets" />
                <Stat
                    label="Assets affected"
                    value={fmtInt(summary.assetsWithOpenIssues)}
                    hint={`${fmtInt(summary.total - summary.assetsWithOpenIssues)} clean`}
                />
                <Stat
                    label="Avg per affected"
                    value={avgIssuesPerAsset > 0 ? avgIssuesPerAsset.toFixed(1) : '—'}
                    hint="issues per impacted asset"
                />
                <Stat
                    label="Plants with issues"
                    value={fmtInt(plantsWithIssues.length)}
                    hint={`${fmtInt(perPlant.length)} total in scope`}
                />
            </StatGroup>

            <ListPanel title="Assets With the Most Open Issues" note={`Showing ${topIssueAssets.length}`}>
                <AssetWatchlistTable
                    headerLabel="Open issues"
                    onSelect={onSelectAsset}
                    rows={topIssueAssets}
                    valueAccessor={(row) => row.openIssues}
                    valueFormatter={(value) => fmtInt(value)}
                />
            </ListPanel>

            <TablePanel
                columns={PLANT_ISSUE_COLUMNS}
                empty="No open issues on any plant in scope."
                note={`Showing ${plantsWithIssues.length}`}
                rows={plantsWithIssues}
                title="Issues by Plant"
            />
        </div>
    )
}

export default AssetStatisticsIssuesPage
