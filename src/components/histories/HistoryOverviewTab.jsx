/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { DateUtility } from '../../utils/dates/DateUtility'
import { HistoryUtility } from '../../utils/histories/HistoryUtility'
import StatCard from '../statistics/StatCard'
import StatCardGrid from '../statistics/StatCardGrid'
import UserLabel from '../users/UserLabel'
import TimelineItem, { Timeline, TimelineSectionTitle } from './TimelineItem'

/** Computes the status distribution (days and percentages) for the overview chart. */
function computeStatusDistribution(allStatusPeriodsData, currentStatus, totalDaysSinceCreation) {
    if (allStatusPeriodsData.length === 0) {
        const fallbackDays = totalDaysSinceCreation > 0 ? totalDaysSinceCreation : 1
        return {
            statusDaysMap: { [currentStatus]: fallbackDays },
            statusPercentages: [{ days: fallbackDays, percentage: '100.0', status: currentStatus }],
            totalShopDays: 0
        }
    }
    const statusDaysMap = {}
    allStatusPeriodsData.forEach((period) => {
        statusDaysMap[period.status] = (statusDaysMap[period.status] ?? 0) + period.days
    })
    const statusPercentages = Object.entries(statusDaysMap)
        .map(([status, days]) => ({
            days,
            percentage: totalDaysSinceCreation > 0 ? ((days / totalDaysSinceCreation) * 100).toFixed(1) : 0,
            status
        }))
        .sort((a, b) => b.days - a.days)
    const totalShopDays = allStatusPeriodsData.filter((p) => p.status === 'In Shop').reduce((sum, p) => sum + p.days, 0)
    return { statusDaysMap, statusPercentages, totalShopDays }
}

/** Horizontal stacked bar and legend showing how status time was distributed. */
function StatusDistributionBar({ statusPercentages }) {
    return (
        <div className="flex flex-col gap-3 rounded-card border border-border-light bg-bg-primary p-4">
            <TimelineSectionTitle title="Asset Status Distribution" />
            <div className="flex h-3 divide-x-2 divide-bg-primary overflow-hidden rounded-[3px] bg-bg-tertiary">
                {statusPercentages.map(
                    (sp, idx) =>
                        parseFloat(sp.percentage) > 0 && (
                            <div
                                key={idx}
                                style={{
                                    background: HistoryUtility.getStatusColor(sp.status),
                                    width: `${sp.percentage}%`
                                }}
                                title={`${sp.status}: ${sp.percentage}%`}
                            />
                        )
                )}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
                {statusPercentages.map((sp, idx) => (
                    <span key={idx} className="inline-flex items-center gap-2">
                        <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ background: HistoryUtility.getStatusColor(sp.status) }}
                        />
                        <span className="font-medium text-text-primary">{sp.status}</span>
                        <span className="tabular-nums text-text-secondary">
                            {sp.days}d · {sp.percentage}%
                        </span>
                    </span>
                ))}
            </div>
        </div>
    )
}

/**
 * Overview tab: shows the asset's status distribution, top-line stats, and a
 * chronological list of every status period with start/end attribution.
 */
export default function HistoryOverviewTab({ allStatusPeriodsData, history, item }) {
    const currentStatus = item.status ?? 'Unknown'
    const oldestEntry =
        history.length > 0
            ? new Date(Math.min(...history.map((h) => new Date(h.changedAt ?? h.changed_at))))
            : new Date()
    const totalDaysSinceCreation = HistoryUtility.daysBetween(oldestEntry, new Date())
    const { statusDaysMap, statusPercentages, totalShopDays } = computeStatusDistribution(
        allStatusPeriodsData,
        currentStatus,
        totalDaysSinceCreation
    )
    return (
        <div className="flex flex-col gap-6">
            <StatusDistributionBar statusPercentages={statusPercentages} />
            <StatCardGrid>
                <StatCard label="Current Status" value={currentStatus} />
                <StatCard label="Total Status Changes" value={allStatusPeriodsData.length} />
                <StatCard label="Total Shop Days" value={totalShopDays} />
                <StatCard label="Days Since Creation" value={totalDaysSinceCreation} />
            </StatCardGrid>
            <Timeline title="Status Timeline">
                {allStatusPeriodsData.length === 0 ? (
                    <TimelineItem
                        date="Since Creation"
                        dotColor={HistoryUtility.getStatusColor(currentStatus)}
                        end={HistoryUtility.pluralizeDays(statusDaysMap[currentStatus])}
                        isCurrent
                        label={currentStatus}
                    >
                        <div className="mt-1 text-[12px] text-text-secondary">No status changes recorded</div>
                    </TimelineItem>
                ) : (
                    allStatusPeriodsData
                        .slice()
                        .reverse()
                        .map((period, index) => (
                            <TimelineItem
                                key={index}
                                date={`${DateUtility.formatDate(period.startTimestamp)} - ${
                                    period.endTimestamp ? DateUtility.formatDate(period.endTimestamp) : 'Present'
                                }`}
                                dotColor={HistoryUtility.getStatusColor(period.status)}
                                end={HistoryUtility.pluralizeDays(period.days)}
                                isCurrent={period.isCurrent}
                                label={period.status}
                            >
                                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-text-secondary">
                                    <span>
                                        Started by: <UserLabel userId={period.changedBy} size="small" />
                                    </span>
                                    {period.endChangedBy && (
                                        <span>
                                            Ended by: <UserLabel userId={period.endChangedBy} size="small" />
                                        </span>
                                    )}
                                </div>
                            </TimelineItem>
                        ))
                )}
            </Timeline>
        </div>
    )
}
