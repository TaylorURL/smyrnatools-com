/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { DateUtility } from '../../utils/dates/DateUtility'
import { HistoryUtility } from '../../utils/histories/HistoryUtility'
import EmptyState from '../layout/EmptyState'
import StatCard from '../statistics/StatCard'
import StatCardGrid from '../statistics/StatCardGrid'
import TimelineItem, { Timeline, TimelineSectionTitle } from './TimelineItem'

/** A ruled row with a bar showing one position's share of total changes. The outer columns have
 *  fixed widths so every bar is drawn to the same scale. */
function PositionDistributionRow({ data }) {
    return (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-border-light py-3 last:border-b-0 md:grid-cols-[160px_minmax(0,1fr)_128px]">
            <span className="text-[13px] font-medium text-text-primary">{data.position}</span>
            <div className="col-span-2 row-start-2 h-2 overflow-hidden rounded-[3px] bg-bg-tertiary md:col-span-1 md:row-start-auto">
                <div className="h-full rounded-r-[3px] bg-accent" style={{ width: `${data.percentage}%` }} />
            </div>
            <span className="text-right text-[12px] tabular-nums text-text-secondary">
                {data.count} {data.count === 1 ? 'time' : 'times'} ·{' '}
                <span className="font-medium text-text-primary">{data.percentage}%</span>
            </span>
        </div>
    )
}

/**
 * Position history tab: shows the operator's position runs as a timeline plus a
 * "distribution" panel ranking each position by frequency.
 */
export default function HistoryPositionTab({ positionData }) {
    if (positionData.length === 0) {
        return (
            <EmptyState icon="fa-history" title="No position history available">
                Position changes will appear here once they are recorded.
            </EmptyState>
        )
    }
    const positionCounts = HistoryUtility.countByKey(positionData, (e) => e.position)
    const totalChanges = positionData.length
    const currentPosition = positionData[positionData.length - 1].position
    const chartData = Object.entries(positionCounts)
        .map(([position, count]) => ({ count, percentage: ((count / totalChanges) * 100).toFixed(1), position }))
        .sort((a, b) => b.count - a.count)
    const timeline = HistoryUtility.buildConsolidatedTimeline(positionData, 'position', (e) => e.position)
    return (
        <div className="flex flex-col gap-6">
            <StatCardGrid>
                <StatCard label="Current Position" value={currentPosition} />
                <StatCard label="Total Changes" value={totalChanges} />
                <StatCard label="Unique Positions" value={Object.keys(positionCounts).length} />
                <StatCard label="Most Frequent" value={HistoryUtility.findMostFrequent(positionCounts)} />
            </StatCardGrid>
            <Timeline title="Position Timeline">
                {timeline
                    .slice()
                    .reverse()
                    .map((entry, index) => (
                        <TimelineItem
                            key={index}
                            date={`${DateUtility.formatDate(entry.startDate)} - ${
                                entry.endDate ? DateUtility.formatDate(entry.endDate) : 'Present'
                            }`}
                            end={HistoryUtility.formatDuration(entry.duration)}
                            isCurrent={entry.isCurrent}
                            label={entry.position}
                        />
                    ))}
            </Timeline>
            <section>
                <TimelineSectionTitle title="Position Distribution" />
                {chartData.map((data) => (
                    <PositionDistributionRow key={data.position} data={data} />
                ))}
            </section>
        </div>
    )
}
