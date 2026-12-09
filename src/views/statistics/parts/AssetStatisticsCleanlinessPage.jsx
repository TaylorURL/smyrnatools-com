import React from 'react'

import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import StarRating from '../../../components/ratings/StarRating'
import { DEFAULT_ACCENT_COLOR } from '../../../constants/themes/ThemeConstants'
import { fmtFloat, fmtInt, fmtPct } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { starLabel } from '../../../utils/statistics/PersonStatisticsUtility'
import { AssetWatchlistTable } from './AssetWatchlistTable'
import { CategoricalBarChart } from './CategoricalBarChart'
import { CleanlinessPlantList } from './CleanlinessPlantList'

function StarStrip({ rating }) {
    return <StarRating value={rating} tone="warning" size="sm" />
}

/** Cleanliness: ratings 1 to 5, per plant, and the dirty list. Shown only if an asset has a rating;
 *  "not yet rated" gets its own tile. */
export function AssetStatisticsCleanlinessPage({ accentColor, onSelectAsset, stats }) {
    const accent = accentColor || DEFAULT_ACCENT_COLOR
    const { cleanlinessByPlant, cleanlinessDistribution, dirtyAssets, summary } = stats

    const distribution = cleanlinessDistribution.map((row) => ({
        count: row.count,
        label: starLabel(row.rating),
        rating: row.rating
    }))
    const dirtyRatePct = summary.total > 0 ? (summary.dirtyCount / summary.total) * 100 : 0

    return (
        <div className="flex flex-col gap-4">
            <StatGroup columns={4}>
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

            <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
                <Panel title="Cleanliness Distribution" innerClassName="p-3">
                    <CategoricalBarChart accent={accent} data={distribution} height={220} />
                    <div className="mt-2 text-[11px] text-text-tertiary">Below 3 Stars counts as dirty.</div>
                </Panel>
                <Panel title="Average Rating by Plant" innerClassName="p-3">
                    <CleanlinessPlantList accent={accent} rows={cleanlinessByPlant} />
                </Panel>
            </div>

            <Panel
                title="Dirty Fleet"
                innerClassName="p-0"
                right={<span className="text-[11px] text-text-tertiary">{`Showing ${dirtyAssets.length}`}</span>}
            >
                <AssetWatchlistTable
                    headerLabel="Rating"
                    onSelect={onSelectAsset}
                    rows={dirtyAssets}
                    valueAccessor={(row) => row.rating}
                    valueFormatter={(value) => <StarStrip rating={value} />}
                />
            </Panel>
        </div>
    )
}

export default AssetStatisticsCleanlinessPage
