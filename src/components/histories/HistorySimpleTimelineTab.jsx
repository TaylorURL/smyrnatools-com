import React from 'react'

import { DateUtility } from '../../utils/dates/DateUtility'
import { HistoryUtility } from '../../utils/histories/HistoryUtility'
import EmptyState from '../layout/EmptyState'
import StatCard from '../statistics/StatCard'
import StatCardGrid from '../statistics/StatCardGrid'
import TimelineItem, { Timeline } from './TimelineItem'

/** Simple timeline used by the plant and status tabs. `statsConfig` lists the stat cards, and
 *  `valueKey` names the field shown at the top of each row. */
export default function HistorySimpleTimelineTab({ data, emptySubtitle, emptyTitle, statsConfig, title, valueKey }) {
    if (data.length === 0) {
        return (
            <EmptyState icon="fa-history" title={emptyTitle}>
                {emptySubtitle}
            </EmptyState>
        )
    }
    const counts = HistoryUtility.countByKey(data, (e) => e[valueKey])
    const timeline = HistoryUtility.buildConsolidatedTimeline(data, valueKey, (e) => e[valueKey])
    const currentValue = data[data.length - 1][valueKey]
    return (
        <div className="flex flex-col gap-6">
            <StatCardGrid>
                {statsConfig.map((stat, idx) => (
                    <StatCard
                        key={idx}
                        label={stat.label}
                        value={stat.value({ counts, currentValue, data, timeline })}
                    />
                ))}
            </StatCardGrid>
            <Timeline title={title}>
                {timeline
                    .slice()
                    .reverse()
                    .map((entry, index) => (
                        <TimelineItem
                            key={index}
                            date={DateUtility.formatDate(entry.startDate)}
                            end={HistoryUtility.pluralizeDays(entry.days)}
                            isCurrent={entry.isCurrent}
                            label={entry[valueKey]}
                        />
                    ))}
            </Timeline>
        </div>
    )
}
