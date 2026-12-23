import React from 'react'

import { ASSET_TYPES_WITH_OPERATORS } from '../../constants/histories/HistoryConstants'
import StatCard from '../statistics/StatCard'
import StatCardGrid from '../statistics/StatCardGrid'
import { TimelineSectionTitle } from './TimelineItem'

/** A short centred message: a 15px line and an optional 13px line under it. */
function SummaryNotice({ children, line, title }) {
    return (
        <div className="flex flex-col items-center justify-center gap-1 px-4 py-10 text-center">
            <p className="m-0 text-[15px] font-medium text-text-primary">{title}</p>
            {line && <p className="m-0 text-[13px] text-text-secondary">{line}</p>}
            {children}
        </div>
    )
}

/** The AI summary on the timeline tab: its loading, error and empty states, or the typed text and
 *  totals. The part not typed yet is laid out but invisible, so nothing below it moves. */
export default function HistoryAISummary({
    aiDisplayText,
    aiSummary,
    aiSummaryError,
    aiSummaryLoading,
    handleRegenerateAISummary,
    history,
    issues,
    isTypingComplete,
    operatorData,
    statusData,
    type
}) {
    if (aiSummaryLoading) {
        return <SummaryNotice title="Analyzing history" line="This may take a moment." />
    }
    if (aiSummaryError) {
        return (
            <SummaryNotice title="Couldn't generate the analysis" line="Try again in a moment.">
                <button type="button" onClick={handleRegenerateAISummary} className="btn-secondary mt-4">
                    Try Again
                </button>
            </SummaryNotice>
        )
    }
    if (!aiSummary) {
        return <SummaryNotice title="No analysis available" />
    }
    const showOperatorStats = ASSET_TYPES_WITH_OPERATORS.includes(type)
    return (
        <div className="flex flex-col gap-4">
            <TimelineSectionTitle title={`Analysis · ${history.length} entries`} />
            <div className="relative whitespace-pre-wrap text-[13px] leading-relaxed text-text-primary">
                {aiDisplayText}
                {!isTypingComplete && (
                    <>
                        <span className="absolute ml-1 mt-1 h-3 w-0.5 animate-pulse bg-text-tertiary motion-reduce:animate-none" />
                        <span className="invisible">{aiSummary.slice(aiDisplayText.length)}</span>
                    </>
                )}
            </div>
            <div
                className={`flex flex-col items-start gap-4 [&>:first-child]:w-full ${isTypingComplete ? '' : 'invisible'}`}
            >
                <StatCardGrid columns={2}>
                    <StatCard value={history.length} label="Total changes" />
                    <StatCard value={statusData.length} label="Status changes" />
                    {showOperatorStats && <StatCard value={operatorData.length} label="Operator changes" />}
                    <StatCard value={issues.length} label="Total issues" />
                </StatCardGrid>
                <button type="button" onClick={handleRegenerateAISummary} className="btn-secondary">
                    <i className="fas fa-sync-alt text-[12px]" aria-hidden="true" />
                    Regenerate Analysis
                </button>
            </div>
        </div>
    )
}
