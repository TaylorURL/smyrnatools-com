import React from 'react'

import { HistoryUtility } from '../../utils/histories/HistoryUtility'
import EmptyState from '../layout/EmptyState'
import UserLabel from '../users/UserLabel'
import HistoryAISummary from './HistoryAISummary'
import TimelineItem, { Timeline, ValueChange } from './TimelineItem'

/** One change: which field, when, what it was and became, and who changed it. */
function HistoryChangeRow({ entry, formatValue, type }) {
    const fieldName = entry.fieldName ?? entry.field_name
    const newValue = formatValue(fieldName, entry.newValue ?? entry.new_value)
    return (
        <TimelineItem
            date={HistoryUtility.formatHistoryTimestamp(entry.changedAt ?? entry.changed_at)}
            label={HistoryUtility.formatFieldName(fieldName, type)}
            narrowDate
        >
            <div className="mt-1 flex flex-col items-start gap-1">
                {fieldName === 'created' ? (
                    <span className="text-[13px] font-medium text-text-primary">{newValue}</span>
                ) : (
                    <ValueChange from={formatValue(fieldName, entry.oldValue ?? entry.old_value)} to={newValue} />
                )}
                <UserLabel userId={entry.changedBy ?? entry.changed_by} size="small" showIcon />
            </div>
        </TimelineItem>
    )
}

/** Timeline tab: every change, with the AI summary beside it from 1024px and above it below that.
 *  Beside it, the summary hides once the reader scrolls past the first screen. */
export default function HistoryTimelineTab({
    analysisVisible,
    formatValue,
    history,
    sortedHistory,
    type,
    ...summaryProps
}) {
    return (
        <div className="flex flex-col gap-6 lg:flex-row">
            <div className="min-w-0 lg:flex-[3]">
                {sortedHistory.length === 0 ? (
                    <EmptyState icon="fa-history" title={`No history records found for this ${type}.`}>
                        {`History entries will appear here when changes are made to this ${type}.`}
                    </EmptyState>
                ) : (
                    <Timeline>
                        {sortedHistory.map((entry, index) => (
                            <HistoryChangeRow
                                key={entry.id ?? index}
                                entry={entry}
                                formatValue={formatValue}
                                type={type}
                            />
                        ))}
                    </Timeline>
                )}
            </div>
            <div
                className={`min-w-0 animate-fade-in border-border-light motion-reduce:animate-none max-lg:order-first max-lg:border-b max-lg:pb-6 lg:flex-[2] lg:border-l lg:pl-6 ${
                    analysisVisible ? '' : 'lg:hidden'
                }`}
            >
                <HistoryAISummary {...summaryProps} history={history} type={type} />
            </div>
        </div>
    )
}
