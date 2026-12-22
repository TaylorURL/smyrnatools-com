import React from 'react'

import { RATING_LABELS } from '../../constants/histories/HistoryConstants'
import { DateUtility } from '../../utils/dates/DateUtility'
import EmptyState from '../layout/EmptyState'
import StarRating from '../ratings/StarRating'
import StatCard from '../statistics/StatCard'
import StatCardGrid from '../statistics/StatCardGrid'
import UserLabel from '../users/UserLabel'
import TimelineItem, { Timeline } from './TimelineItem'

/**
 * Operator ratings tab: shows current/average/highest stats plus a reverse-
 * chronological timeline of every rating change with the author.
 */
export default function HistoryRatingsTab({ ratingsData }) {
    if (ratingsData.length === 0) {
        return (
            <EmptyState icon="fa-star" title="No rating history available">
                Rating changes will be charted here once they are recorded.
            </EmptyState>
        )
    }
    const avgRating = ratingsData.reduce((sum, d) => sum + d.rating, 0) / ratingsData.length
    const currentRating = ratingsData[ratingsData.length - 1].rating
    const highestRating = Math.max(...ratingsData.map((d) => d.rating))
    return (
        <div className="flex flex-col gap-6">
            <StatCardGrid>
                <StatCard
                    label="Current Rating"
                    value={currentRating > 0 ? <StarRating value={currentRating} size="sm" tone="warning" /> : 'None'}
                    sublabel={currentRating > 0 ? RATING_LABELS[currentRating] : undefined}
                />
                <StatCard
                    label="Average Rating"
                    value={<StarRating value={avgRating} size="sm" tone="warning" showValue valueFormat="decimal" />}
                />
                <StatCard
                    label="Highest Rating"
                    value={<StarRating value={highestRating} size="sm" tone="warning" />}
                />
                <StatCard label="Total Changes" value={ratingsData.length} />
            </StatCardGrid>
            <Timeline title="Rating Timeline">
                {ratingsData
                    .slice()
                    .reverse()
                    .map((entry, index) => (
                        <TimelineItem
                            key={index}
                            date={DateUtility.formatDate(entry.timestamp)}
                            isCurrent={index === 0}
                            label={
                                <>
                                    <StarRating value={entry.rating} size="xs" tone="warning" />
                                    {RATING_LABELS[entry.rating]}
                                </>
                            }
                        >
                            <UserLabel userId={entry.changedBy} size="small" className="mt-1" showIcon />
                        </TimelineItem>
                    ))}
            </Timeline>
        </div>
    )
}
