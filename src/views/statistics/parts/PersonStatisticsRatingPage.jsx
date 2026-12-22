import React from 'react'

import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import StarRating from '../../../components/ratings/StarRating'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { starLabel } from '../../../utils/statistics/PersonStatisticsUtility'
import { CategoricalBarChart } from './CategoricalBarChart'
import { NAME_COLUMN, PLANT_CODE_COLUMN, TablePanel } from './StatisticsPanels'

const LOW_RATED_COLUMNS = [
    NAME_COLUMN,
    PLANT_CODE_COLUMN,
    { label: 'Position', value: (row) => row.position },
    { label: 'Status', value: (row) => row.status },
    {
        kind: 'total',
        label: 'Rating',
        value: (row) => (
            <StarRating
                value={row.rating}
                size="sm"
                tone="warning"
                showValue
                valueFormat="decimal"
                className="max-md:w-[84px] max-md:flex-wrap max-md:justify-end max-md:gap-y-1"
            />
        )
    }
]

export function PersonStatisticsRatingPage({ stats }) {
    const { lowestRatedOperators, ratingDistribution, summary } = stats
    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat
                    label="Avg rating"
                    value={
                        summary.avgRating != null ? (
                            <StarRating
                                value={summary.avgRating}
                                size="sm"
                                tone="warning"
                                showValue
                                valueFormat="decimal"
                            />
                        ) : (
                            '—'
                        )
                    }
                    hint={`${fmtInt(summary.ratingSamples)} rated`}
                />
                <Stat
                    label={
                        <span className="inline-flex items-center gap-1">
                            At 5
                            <StarRating value={5} tone="warning" size="xs" />
                        </span>
                    }
                    value={fmtInt(ratingDistribution.find((r) => r.label === starLabel(5))?.count || 0)}
                    hint="top performers"
                />
                <Stat
                    label={
                        <span className="inline-flex items-center gap-1">
                            At 1–2
                            <StarRating value={2} tone="warning" size="xs" />
                        </span>
                    }
                    value={fmtInt(
                        (ratingDistribution.find((r) => r.label === starLabel(1))?.count || 0) +
                            (ratingDistribution.find((r) => r.label === starLabel(2))?.count || 0)
                    )}
                    hint="needs attention"
                />
                <Stat
                    label="Unrated"
                    value={fmtInt(ratingDistribution.find((r) => r.label === 'Unrated')?.count || 0)}
                    hint="no rating recorded"
                />
            </StatGroup>
            <Panel title="Rating Distribution">
                <CategoricalBarChart data={ratingDistribution} />
            </Panel>
            <TablePanel
                columns={LOW_RATED_COLUMNS}
                fitsFrom={372}
                empty="No low-rated operators in scope. Roster is healthy."
                note={`Showing ${lowestRatedOperators.length}`}
                rows={lowestRatedOperators}
                title="Operators That Need Attention"
            />
        </div>
    )
}
