import React from 'react'

import { SEVERITY_TO_TONE } from '../../constants/issues/IssueModalConstants'
import { DateUtility } from '../../utils/dates/DateUtility'
import { HistoryUtility } from '../../utils/histories/HistoryUtility'
import Badge from '../badges/Badge'
import EmptyState from '../layout/EmptyState'
import ErrorMessage from '../shell/ErrorMessage'
import StatCard from '../statistics/StatCard'
import StatCardGrid from '../statistics/StatCardGrid'
import TimelineItem, { Timeline } from './TimelineItem'

/** Combines service entries and issues into one chronological timeline. */
function buildCombinedTimeline(serviceData, issues) {
    return [
        ...serviceData.map((s) => ({
            changedBy: s.changedBy,
            date: s.serviceDate,
            serviceType: s.serviceType,
            timestamp: s.timestamp,
            type: 'service'
        })),
        ...issues.map((issue) => ({
            completedDate: issue.time_completed,
            date: issue.time_created,
            isCompleted: !!issue.time_completed,
            issue,
            timestamp: issue.time_created,
            type: 'issue'
        }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date))
}

/** An issue in the combined timeline: how serious, what is wrong, who reported it and when it was
 *  resolved, with its actions at the end of the row. */
function IssueRow({ entry, getCreatorName, onCompleteIssue, onDeleteIssue }) {
    const issue = entry.issue
    return (
        <TimelineItem
            badge={entry.isCompleted && <Badge tone="success">Resolved</Badge>}
            date={HistoryUtility.formatHistoryDate(issue.time_created)}
            end={
                <div className="flex items-center gap-2">
                    {!entry.isCompleted && (
                        <button
                            type="button"
                            onClick={() => onCompleteIssue(issue.id)}
                            title="Mark as resolved"
                            aria-label="Mark resolved, mark issue as resolved"
                            className="btn-secondary"
                        >
                            <i className="fas fa-check text-[12px]" aria-hidden="true" />
                            Mark resolved
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => onDeleteIssue(issue.id)}
                        title="Delete issue"
                        aria-label="Delete issue"
                        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-status-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none"
                    >
                        <i className="fas fa-trash text-[12px]" aria-hidden="true" />
                    </button>
                </div>
            }
            label={<Badge tone={SEVERITY_TO_TONE[issue.severity] ?? 'warning'}>{issue.severity}</Badge>}
        >
            <div className="mt-1 text-[13px] text-text-primary">{issue.issue}</div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-text-secondary">
                <span>
                    <i className="fas fa-user mr-2" aria-hidden="true" />
                    {getCreatorName(issue)}
                </span>
                {entry.isCompleted && (
                    <span className="tabular-nums">
                        <i className="fas fa-check mr-2" aria-hidden="true" />
                        {HistoryUtility.formatHistoryDate(entry.completedDate)}
                    </span>
                )}
            </div>
        </TimelineItem>
    )
}

/** Service tab: service entries and issues in one timeline, by date. Issue rows can be deleted
 *  or marked resolved. */
export default function HistoryServiceTab({
    error,
    getCreatorName,
    issues,
    onCompleteIssue,
    onDeleteIssue,
    serviceData,
    setError
}) {
    const sortedIssues = [...issues].sort((a, b) => new Date(b.time_created) - new Date(a.time_created))
    const openIssues = sortedIssues.filter((issue) => !issue.time_completed)
    const resolvedIssues = sortedIssues.filter((issue) => issue.time_completed)
    if (serviceData.length === 0 && issues.length === 0) {
        return (
            <EmptyState icon="fa-wrench" title="No service history or issues available">
                Service records and issues will appear here once they are logged.
            </EmptyState>
        )
    }
    const actualServices = serviceData.filter((s) => s.serviceType === 'Service')
    const lastService = actualServices[actualServices.length - 1] ?? null
    const daysSinceLastService = lastService
        ? HistoryUtility.daysBetween(new Date(lastService.serviceDate), new Date())
        : null
    const combinedTimeline = buildCombinedTimeline(serviceData, issues)
    return (
        <div className="flex flex-col gap-6">
            <StatCardGrid>
                {lastService && (
                    <StatCard
                        label="Last Service"
                        value={DateUtility.formatDate(lastService.serviceDate)}
                        sublabel={`${daysSinceLastService} days ago`}
                    />
                )}
                <StatCard label="Open Issues" value={openIssues.length} />
                <StatCard label="Resolved" value={resolvedIssues.length} />
            </StatCardGrid>
            <ErrorMessage message={error} onDismiss={() => setError(null)} />
            <Timeline title="Timeline">
                {combinedTimeline.map((entry, index) =>
                    entry.type === 'service' ? (
                        <TimelineItem
                            key={`service-${index}`}
                            date={DateUtility.formatDate(entry.date)}
                            label={
                                <>
                                    <i className="fas fa-wrench text-[12px] text-text-secondary" aria-hidden="true" />
                                    {entry.serviceType}
                                </>
                            }
                        />
                    ) : (
                        <IssueRow
                            key={`issue-${entry.issue.id}`}
                            entry={entry}
                            getCreatorName={getCreatorName}
                            onCompleteIssue={onCompleteIssue}
                            onDeleteIssue={onDeleteIssue}
                        />
                    )
                )}
            </Timeline>
        </div>
    )
}
