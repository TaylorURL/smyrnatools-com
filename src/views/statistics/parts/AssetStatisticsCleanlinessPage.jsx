import React from 'react'

import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import StarRating from '../../../components/ratings/StarRating'
import { fmtFloat, fmtInt, fmtPct } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { starLabel } from '../../../utils/statistics/PersonStatisticsUtility'
import { AssetWatchlistTable } from './AssetWatchlistTable'
import { CategoricalBarChart } from './CategoricalBarChart'
import { CleanlinessPlantList } from './CleanlinessPlantList'
import { ChartNote, ListPanel, PanelRow } from './StatisticsPanels'

function StarStrip({ rating }) {
    return <StarRating value={rating} tone="warning" size="sm" />
}

/** Cleanliness: ratings 1 to 5, per plant, and the dirty list. Shown only if an asset has a rating;
 *  "not yet rated" gets its own tile. */
export function AssetStatisticsCleanlinessPage({ onSelectAsset, stats }) {
    const { cleanlinessByPlant, cleanlinessDistribution, dirtyAssets, summary } = stats

    const distribution = cleanlinessDistribution.map((row) => ({
        count: row.count,
        label: starLabel(row.rating),
        rating: row.rating
    }))
    const dirtyRatePct = summary.total > 0 ? (summary.dirtyCount / summary.total) * 100 : 0

    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat
                    label="Avg rating"
                    value={summary.cleanlinessAvg != null ? `${fmtFloat(summary.cleanlinessAvg)} Stars` : '—'}
                    hint={`across ${fmtInt(summary.cleanlinessSamples)} rated assets`}
                />
                <Stat
                    label="Dirty assets"
                    value={fmtInt(summary.dirtyCount)}
                    hint={`${fmtPct(dirtyRatePct)} of fleet`}
                />
                <Stat
                    label="Not yet rated"
                    value={fmtInt(summary.total - summary.cleanlinessSamples)}
                    hint="no cleanliness signal"
                />
                <Stat label="Plants rated" value={fmtInt(cleanlinessByPlant.length)} hint="have at least one rating" />
            </StatGroup>

            <PanelRow>
                <Panel title="Cleanliness Distribution">
                    <CategoricalBarChart data={distribution} />
                    <ChartNote>Below 3 Stars counts as dirty.</ChartNote>
                </Panel>
                <Panel title="Average Rating by Plant">
                    <CleanlinessPlantList rows={cleanlinessByPlant} />
                </Panel>
            </PanelRow>

            <ListPanel title="Dirty Fleet" note={`Showing ${dirtyAssets.length}`}>
                <AssetWatchlistTable
                    headerLabel="Rating"
                    onSelect={onSelectAsset}
                    rows={dirtyAssets}
                    valueAccessor={(row) => row.rating}
                    valueFormatter={(value) => <StarStrip rating={value} />}
                />
            </ListPanel>
        </div>
    )
}

export default AssetStatisticsCleanlinessPage
