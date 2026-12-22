import React from 'react'

import { DateUtility } from '../../utils/dates/DateUtility'
import { HistoryUtility } from '../../utils/histories/HistoryUtility'
import EmptyState from '../layout/EmptyState'
import StatCard from '../statistics/StatCard'
import StatCardGrid from '../statistics/StatCardGrid'
import TimelineItem, { Timeline } from './TimelineItem'

/** Computes delta miles + days between this entry and the previous chronological one. */
function computeDelta(mileageData, reversedIndex, entry) {
    if (reversedIndex <= 0) return { daysSince: 0, milesDriven: 0 }
    const previous = mileageData[reversedIndex - 1]
    return {
        daysSince: HistoryUtility.daysBetween(previous.date, entry.date),
        milesDriven: entry.mileage - previous.mileage
    }
}

/**
 * Pickup truck mileage tab: shows current/avg/total stats and a timeline of
 * every mileage update, including the miles-driven and days-elapsed delta.
 */
export default function HistoryMileageTab({ mileageData }) {
    if (mileageData.length === 0) {
        return (
            <EmptyState icon="fa-history" title="No mileage history available">
                Mileage updates will be tracked here once they are recorded.
            </EmptyState>
        )
    }
    const currentMileage = mileageData[mileageData.length - 1].mileage
    const totalMileageChange = currentMileage - mileageData[0].mileage
    const avgMileage = mileageData.reduce((sum, d) => sum + d.mileage, 0) / mileageData.length
    const milestone = HistoryUtility.getMaintenanceMilestone(currentMileage)
    return (
        <div className="flex flex-col gap-6">
            <StatCardGrid>
                <StatCard label="Current Mileage" value={currentMileage.toLocaleString()} sublabel={milestone.label} />
                <StatCard
                    label="Total Change"
                    value={`${totalMileageChange > 0 ? '+' : ''}${totalMileageChange.toLocaleString()}`}
                    sublabel="miles tracked"
                />
                <StatCard label="Average" value={Math.round(avgMileage).toLocaleString()} sublabel="miles" />
                <StatCard label="Updates" value={mileageData.length} sublabel="recorded" />
            </StatCardGrid>
            <Timeline title="Mileage Timeline">
                {mileageData
                    .slice()
                    .reverse()
                    .map((entry, index) => {
                        const reversedIndex = mileageData.length - 1 - index
                        const { daysSince, milesDriven } = computeDelta(mileageData, reversedIndex, entry)
                        return (
                            <TimelineItem
                                key={index}
                                date={DateUtility.formatDate(entry.timestamp)}
                                end={
                                    milesDriven > 0 &&
                                    daysSince > 0 &&
                                    `+${milesDriven.toLocaleString()} miles in ${HistoryUtility.pluralizeDays(daysSince)}`
                                }
                                isCurrent={index === 0}
                                label={`${entry.mileage.toLocaleString()} miles`}
                            />
                        )
                    })}
            </Timeline>
        </div>
    )
}
