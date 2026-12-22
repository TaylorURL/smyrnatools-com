import React from 'react'

import { DateUtility } from '../../utils/dates/DateUtility'
import { HistoryUtility } from '../../utils/histories/HistoryUtility'
import Badge from '../badges/Badge'
import EmptyState from '../layout/EmptyState'
import StatCard from '../statistics/StatCard'
import StatCardGrid from '../statistics/StatCardGrid'
import TimelineItem, { Timeline } from './TimelineItem'

const STATUS_TO_TONE = {
    Active: 'success',
    Down: 'danger',
    'In Service': 'info',
    Retired: 'neutral',
    Shop: 'info',
    Spare: 'neutral',
    Unknown: 'neutral'
}

const resolveStatusTone = (status) => STATUS_TO_TONE[status] ?? 'neutral'

/** Walks operator entries grouping consecutive same-operator runs. */
function findRunEnd(operatorData, startIndex, operatorName) {
    let endIndex = startIndex + 1
    while (endIndex < operatorData.length && operatorData[endIndex].operator === operatorName) endIndex++
    return {
        days: HistoryUtility.daysBetween(
            operatorData[startIndex].date,
            endIndex < operatorData.length ? operatorData[endIndex].date : new Date()
        ),
        endIndex
    }
}

/** Computes the total days each operator was assigned across all their runs. */
function buildOperatorDurations(operatorData) {
    const durations = {}
    let i = 0
    while (i < operatorData.length) {
        const { days, endIndex } = findRunEnd(operatorData, i, operatorData[i].operator)
        durations[operatorData[i].operator] = (durations[operatorData[i].operator] ?? 0) + days
        i = endIndex
    }
    return durations
}

/** For a stretch with no operator, totals the days spent in each status so the row can show
 *  what state the asset was in. */
function computeStatusPeriodsForEmptyWindow(statusData, periodStart, periodEnd, fallbackStatus, fallbackDays) {
    const statusChangesInPeriod = statusData.filter((s) => {
        const d = new Date(s.timestamp)
        return d >= periodStart && d < periodEnd
    })
    if (statusChangesInPeriod.length === 0) {
        return [{ days: fallbackDays, status: fallbackStatus }]
    }
    const statusDaysMap = {}
    let currentStatus = statusChangesInPeriod[0]
    let statusStart = periodStart
    for (let k = 1; k < statusChangesInPeriod.length; k++) {
        const nextStatus = statusChangesInPeriod[k]
        const statusEnd = new Date(nextStatus.timestamp)
        statusDaysMap[currentStatus.status] =
            (statusDaysMap[currentStatus.status] ?? 0) + HistoryUtility.daysBetween(statusStart, statusEnd)
        currentStatus = nextStatus
        statusStart = statusEnd
    }
    statusDaysMap[currentStatus.status] =
        (statusDaysMap[currentStatus.status] ?? 0) + HistoryUtility.daysBetween(statusStart, periodEnd)
    return Object.entries(statusDaysMap).map(([status, totalDays]) => ({ days: totalDays, status }))
}

/** Builds the timeline of operator stretches. A stretch with no operator also gets the asset's
 *  status totals for that time. */
function buildOperatorTimeline(operatorData, statusData, item) {
    const timeline = []
    let j = 0
    while (j < operatorData.length) {
        const entry = operatorData[j]
        const { days, endIndex } = findRunEnd(operatorData, j, entry.operator)
        let statusPeriods = []
        if (entry.isEmpty) {
            const periodStart = new Date(entry.timestamp)
            const periodEnd = endIndex < operatorData.length ? new Date(operatorData[endIndex].timestamp) : new Date()
            statusPeriods = computeStatusPeriodsForEmptyWindow(
                statusData,
                periodStart,
                periodEnd,
                item.status ?? 'Unknown',
                days
            )
        }
        timeline.push({
            days,
            isCurrent: endIndex >= operatorData.length,
            isEmpty: entry.isEmpty,
            operator: entry.operator,
            startDate: entry.timestamp,
            statusPeriods
        })
        j = endIndex
    }
    return timeline
}

/** Status chip shown under an empty-operator timeline row. */
function StatusDuringEmptyWindow({ statusPeriods }) {
    if (!statusPeriods?.length) return null
    return (
        <div className="mt-1 flex flex-wrap items-center gap-1 text-[12px] text-text-secondary">
            <span className="mr-1">Status during period:</span>
            {statusPeriods.map((sp, spIdx) => (
                <Badge key={spIdx} tone={resolveStatusTone(sp.status)}>
                    {sp.status} ({HistoryUtility.pluralizeDays(sp.days)})
                </Badge>
            ))}
        </div>
    )
}

/** Operators tab: stats on the current, unique and most frequent operators, then the stretches
 *  newest first. A stretch with no operator shows the asset's status during it. */
export default function HistoryOperatorsTab({ item, operatorData, statusData }) {
    if (operatorData.length === 0) {
        return (
            <EmptyState icon="fa-history" title="No operator assignment history available">
                Operator assignments will be charted here once they are recorded.
            </EmptyState>
        )
    }
    const operatorCounts = HistoryUtility.countByKey(operatorData, (e) => e.operator)
    const operatorDurations = buildOperatorDurations(operatorData)
    const uniqueOperators = Object.keys(operatorCounts).filter((op) => op !== 'Empty').length
    const lastEntry = operatorData[operatorData.length - 1]
    const currentOperator = lastEntry ? (lastEntry.isEmpty ? 'Empty' : lastEntry.operator) : null
    const mostFrequentOperator =
        HistoryUtility.findMostFrequent(
            Object.fromEntries(Object.entries(operatorDurations).filter(([op]) => op !== 'Empty'))
        ) ?? 'Not Assigned'
    const consolidatedTimeline = buildOperatorTimeline(operatorData, statusData, item)
    return (
        <div className="flex flex-col gap-6">
            <StatCardGrid>
                <StatCard label="Current Operator" value={currentOperator ?? 'Not Assigned'} />
                <StatCard label="Unique Operators" value={uniqueOperators} />
                <StatCard label="Most Frequent" value={mostFrequentOperator} />
            </StatCardGrid>
            <Timeline title="Assignment Timeline">
                {consolidatedTimeline
                    .slice()
                    .reverse()
                    .map((entry, index) => (
                        <TimelineItem
                            key={index}
                            badge={entry.isEmpty && !entry.isCurrent && <Badge tone="warning">No Operator</Badge>}
                            date={DateUtility.formatDate(entry.startDate)}
                            end={HistoryUtility.pluralizeDays(entry.days)}
                            isCurrent={entry.isCurrent}
                            label={entry.operator}
                        >
                            {entry.isEmpty && <StatusDuringEmptyWindow statusPeriods={entry.statusPeriods} />}
                        </TimelineItem>
                    ))}
            </Timeline>
        </div>
    )
}
