import React, { useEffect, useState } from 'react'

import { HISTORY_TAB_DEFINITIONS } from '../../constants/histories/HistoryConstants'
import { useConfirm } from '../../hooks/dialogs/useConfirm'
import useHistoryAITypewriter from '../../hooks/histories/useHistoryAITypewriter'
import useHistoryAnalysisScrollCollapse from '../../hooks/histories/useHistoryAnalysisScrollCollapse'
import useHistoryData from '../../hooks/histories/useHistoryData'
import { DateUtility } from '../../utils/dates/DateUtility'
import { HistoryUtility } from '../../utils/histories/HistoryUtility'
import HistoryAssignmentsTab from '../histories/HistoryAssignmentsTab'
import HistoryMileageTab from '../histories/HistoryMileageTab'
import HistoryOperatorsTab from '../histories/HistoryOperatorsTab'
import HistoryOverviewTab from '../histories/HistoryOverviewTab'
import HistoryPositionTab from '../histories/HistoryPositionTab'
import HistoryRatingsTab from '../histories/HistoryRatingsTab'
import HistoryServiceTab from '../histories/HistoryServiceTab'
import HistorySimpleTimelineTab from '../histories/HistorySimpleTimelineTab'
import HistoryTimelineTab from '../histories/HistoryTimelineTab'
import HistoryViewModal from '../histories/HistoryViewModal'
import TimelineItem, { Timeline } from '../histories/TimelineItem'
import EmptyState from '../layout/EmptyState'
import Skeleton, { SkeletonStack } from '../layout/Skeleton'
import RatingChart from '../ratings/RatingChart'
import StarRating from '../ratings/StarRating'

/** Builds the field-value formatter the timeline change cards render with. */
function buildFormatValue({ getOperatorName, getUserName, type }) {
    // eslint-disable-next-line react/display-name -- value formatter that occasionally returns JSX (cleanliness_rating), not a React component
    return (fieldName, value) => {
        const key = fieldName?.includes('_')
            ? fieldName
            : String(fieldName ?? '')
                  .replace(/([A-Z])/g, '_$1')
                  .toLowerCase()
        if (key === 'created') return value ?? ''
        if (value === null || value === undefined || value === '') return 'Not Assigned'
        if (key === 'assigned_operator') return getOperatorName(value)
        if (key === 'cleanliness_rating') {
            const n = parseInt(value, 10)
            return Number.isFinite(n) && n > 0 ? <StarRating value={n} tone="warning" size="xs" /> : String(value)
        }
        if (key === 'last_service_date' || key === 'last_chip_date') {
            return value ? DateUtility.formatDate(value) : 'Not Assigned'
        }
        if (type === 'tractor' && key === 'has_blower') return value ? 'Yes' : 'No'
        if (key.includes('date') && value) return DateUtility.formatDate(value)
        if (key === 'assigned_trainer') return getUserName(value)
        return value
    }
}

const PLANT_STATS = [
    { label: 'Current Plant', value: ({ currentValue }) => currentValue },
    { label: 'Total Transfers', value: ({ data }) => data.length },
    { label: 'Unique Plants', value: ({ counts }) => Object.keys(counts).length },
    { label: 'Most Frequent', value: ({ counts }) => HistoryUtility.findMostFrequent(counts) }
]

const STATUS_STATS = [
    { label: 'Current Status', value: ({ currentValue }) => currentValue },
    { label: 'Total Changes', value: ({ data }) => data.length },
    { label: 'Unique Statuses', value: ({ counts }) => Object.keys(counts).length },
    { label: 'Most Frequent', value: ({ counts }) => HistoryUtility.findMostFrequent(counts) }
]

/** Full-screen history for one asset, with tabs per HISTORY_TAB_DEFINITIONS. Opening the timeline
 *  tab starts the summary once. */
function HistoryViewSection({ item, onClose, type }) {
    const confirm = useConfirm()
    const [activeTab, setActiveTab] = useState('timeline')
    const historyState = useHistoryData(item, type)
    const {
        aiSummary,
        aiSummaryError,
        aiSummaryLoading,
        allStatusPeriodsData,
        assignmentsData,
        cleanlinessData,
        conditionData,
        error,
        fetchHistory,
        generateAISummary,
        getOperatorName,
        getUserName,
        handleCompleteIssue,
        handleDeleteIssue,
        handleRegenerateAISummary,
        history,
        isLoading,
        issues,
        mileageData,
        operatorData,
        plantData,
        positionData,
        ratingsData,
        serviceData,
        setError,
        sortedHistory,
        statusData,
        userNames
    } = historyState

    const { analysisVisible, scrollContainerRef } = useHistoryAnalysisScrollCollapse(activeTab)
    const { displayText: aiDisplayText, isTypingComplete } = useHistoryAITypewriter(aiSummary)

    // A failed summary waits for "Try again". Without the error check this effect retries
    // forever (837 requests in 15 minutes once).
    useEffect(() => {
        if (!isLoading && activeTab === 'timeline' && !aiSummary && !aiSummaryLoading && !aiSummaryError) {
            generateAISummary()
        }
    }, [isLoading, activeTab, aiSummary, aiSummaryError, aiSummaryLoading, generateAISummary])

    const itemName = HistoryUtility.resolveItemName(type, item)
    const formatValue = buildFormatValue({ getOperatorName, getUserName, type })
    const getCreatorName = (issue) =>
        issue.created_by && userNames[issue.created_by] ? userNames[issue.created_by] : 'Unknown'

    const onDeleteIssue = async (issueId) => {
        if (!(await confirm({ confirmLabel: 'Delete', title: 'Delete this issue?' }))) return
        try {
            await handleDeleteIssue(issueId)
        } catch {
            setError('Failed to delete issue. Please try again.')
        }
    }

    const onCompleteIssue = async (issueId) => {
        try {
            await handleCompleteIssue(issueId)
        } catch {
            setError('Failed to complete issue. Please try again.')
        }
    }

    const tabs = HISTORY_TAB_DEFINITIONS.filter((tab) => tab.show(type))

    const renderContent = () => {
        if (isLoading) {
            return (
                <SkeletonStack count={1}>
                    <Timeline>
                        {['w-full', 'w-3/4', 'w-5/6', 'w-2/3', 'w-1/2'].map((width) => (
                            <TimelineItem
                                key={width}
                                date={<Skeleton className="h-3 w-28" />}
                                label={<Skeleton className="h-3 w-40" />}
                                narrowDate
                            >
                                <Skeleton className={`mt-2 h-3 ${width}`} />
                            </TimelineItem>
                        ))}
                    </Timeline>
                </SkeletonStack>
            )
        }
        if (error) {
            return (
                <EmptyState
                    icon="fa-exclamation-triangle"
                    title={error}
                    action={
                        <button type="button" className="btn-secondary" onClick={fetchHistory}>
                            Try Again
                        </button>
                    }
                />
            )
        }
        if (history.length === 0 && activeTab !== 'timeline') {
            return (
                <EmptyState icon="fa-history" title={`No history records found for this ${type}.`}>
                    {`History entries will appear here when changes are made to this ${type}.`}
                </EmptyState>
            )
        }
        switch (activeTab) {
            case 'timeline':
                return (
                    <HistoryTimelineTab
                        aiDisplayText={aiDisplayText}
                        aiSummary={aiSummary}
                        aiSummaryError={aiSummaryError}
                        aiSummaryLoading={aiSummaryLoading}
                        analysisVisible={analysisVisible}
                        formatValue={formatValue}
                        handleRegenerateAISummary={handleRegenerateAISummary}
                        history={history}
                        issues={issues}
                        isTypingComplete={isTypingComplete}
                        operatorData={operatorData}
                        sortedHistory={sortedHistory}
                        statusData={statusData}
                        type={type}
                    />
                )
            case 'cleanliness':
                return (
                    <RatingChart
                        data={cleanlinessData}
                        title="Cleanliness Rating Over Time"
                        emptyTitle="No cleanliness rating history available"
                        emptySubtitle="Cleanliness ratings will be charted here once they are recorded."
                    />
                )
            case 'condition':
                return (
                    <RatingChart
                        data={conditionData}
                        title="Condition Rating Over Time"
                        emptyTitle="No condition rating history available"
                        emptySubtitle="Condition ratings will be charted here once they are recorded."
                    />
                )
            case 'overview':
                return <HistoryOverviewTab allStatusPeriodsData={allStatusPeriodsData} history={history} item={item} />
            case 'operators':
                return <HistoryOperatorsTab item={item} operatorData={operatorData} statusData={statusData} />
            case 'service':
                return (
                    <HistoryServiceTab
                        error={error}
                        getCreatorName={getCreatorName}
                        issues={issues}
                        onCompleteIssue={onCompleteIssue}
                        onDeleteIssue={onDeleteIssue}
                        serviceData={serviceData}
                        setError={setError}
                    />
                )
            case 'plant':
                return (
                    <HistorySimpleTimelineTab
                        data={plantData}
                        emptySubtitle="Plant assignments will appear here once they are recorded."
                        emptyTitle="No plant assignment history available"
                        statsConfig={PLANT_STATS}
                        title="Assignment Timeline"
                        valueKey="plant"
                    />
                )
            case 'status':
                return (
                    <HistorySimpleTimelineTab
                        data={statusData}
                        emptySubtitle="Status changes will appear here once they are recorded."
                        emptyTitle="No status history available"
                        statsConfig={STATUS_STATS}
                        title="Status Timeline"
                        valueKey="status"
                    />
                )
            case 'position':
                return <HistoryPositionTab positionData={positionData} />
            case 'ratings':
                return <HistoryRatingsTab ratingsData={ratingsData} />
            case 'mileage':
                return <HistoryMileageTab mileageData={mileageData} />
            case 'assignments':
                return <HistoryAssignmentsTab assignmentsData={assignmentsData} />
            default:
                return null
        }
    }

    return (
        <HistoryViewModal
            activeTab={activeTab}
            itemName={itemName}
            onClose={onClose}
            scrollContainerRef={scrollContainerRef}
            setActiveTab={setActiveTab}
            tabs={tabs}
        >
            {renderContent()}
        </HistoryViewModal>
    )
}

export default HistoryViewSection
