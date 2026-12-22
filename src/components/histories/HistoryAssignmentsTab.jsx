import React from 'react'

import { DateUtility } from '../../utils/dates/DateUtility'
import { HistoryUtility } from '../../utils/histories/HistoryUtility'
import EmptyState from '../layout/EmptyState'
import StatCard from '../statistics/StatCard'
import StatCardGrid from '../statistics/StatCardGrid'
import UserLabel from '../users/UserLabel'
import TimelineItem, { Timeline } from './TimelineItem'

/** Turns the assignment history into one entry per unbroken stretch the operator spent on a
 *  vehicle. A switch or an unassignment ends the stretch. */
function buildAssignmentTimeline(assignmentsData) {
    const timeline = []
    let currentMixerEntry = null
    let currentTractorEntry = null
    const calcDuration = (startDate, endDate) =>
        HistoryUtility.daysBetween(new Date(startDate), endDate ? new Date(endDate) : new Date())
    const finalizeEntry = (current, newTimestamp) => {
        if (!current?.vehicleNumber) return null
        current.endDate = newTimestamp
        current.duration = calcDuration(current.startDate, current.endDate)
        return { ...current }
    }
    assignmentsData.forEach((entry, idx) => {
        const isMixer = entry.assignmentType === 'Mixer'
        const currentEntry = isMixer ? currentMixerEntry : currentTractorEntry
        const finalized = finalizeEntry(currentEntry, entry.timestamp)
        if (finalized) timeline.push(finalized)
        if (entry.vehicleNumber) {
            const newEntry = {
                assignmentType: entry.assignmentType,
                changedBy: entry.changedBy,
                endDate: null,
                isCurrent:
                    idx === assignmentsData.length - 1 ||
                    !assignmentsData.slice(idx + 1).some((e) => e.assignmentType === entry.assignmentType),
                startDate: entry.timestamp,
                vehicleNumber: entry.vehicleNumber
            }
            if (isMixer) currentMixerEntry = newEntry
            else currentTractorEntry = newEntry
        } else if (isMixer) {
            currentMixerEntry = null
        } else {
            currentTractorEntry = null
        }
    })
    ;[currentMixerEntry, currentTractorEntry].forEach((e) => {
        if (e?.vehicleNumber) {
            e.duration = calcDuration(e.startDate, new Date())
            e.isCurrent = true
            timeline.push(e)
        }
    })
    return timeline.sort((a, b) => new Date(b.startDate) - new Date(a.startDate))
}

/**
 * Operator assignments tab: tracks every mixer and tractor the operator has been
 * assigned to, with start/end dates and durations.
 */
export default function HistoryAssignmentsTab({ assignmentsData }) {
    if (assignmentsData.length === 0) {
        return (
            <EmptyState icon="fa-history" title="No assignment history available">
                Vehicle assignments will be tracked here once they are recorded.
            </EmptyState>
        )
    }
    const mixerAssignments = assignmentsData.filter((a) => a.assignmentType === 'Mixer')
    const tractorAssignments = assignmentsData.filter((a) => a.assignmentType === 'Tractor')
    const totalAssignments = assignmentsData.filter((a) => a.isAssignment).length
    const currentMixer = mixerAssignments[mixerAssignments.length - 1]?.vehicleNumber ?? null
    const currentTractor = tractorAssignments[tractorAssignments.length - 1]?.vehicleNumber ?? null
    const consolidatedTimeline = buildAssignmentTimeline(assignmentsData)
    return (
        <div className="flex flex-col gap-6">
            <StatCardGrid>
                <StatCard label="Current Mixer" value={currentMixer ? `#${currentMixer}` : 'Not Assigned'} />
                <StatCard label="Current Tractor" value={currentTractor ? `#${currentTractor}` : 'Not Assigned'} />
                <StatCard label="Total Assignments" value={totalAssignments} />
                <StatCard label="Assignment Changes" value={assignmentsData.length} />
            </StatCardGrid>
            <Timeline title="Assignment Timeline">
                {consolidatedTimeline.map((entry, index) => (
                    <TimelineItem
                        key={index}
                        date={`${DateUtility.formatDate(entry.startDate)} - ${
                            entry.endDate ? DateUtility.formatDate(entry.endDate) : 'Present'
                        }`}
                        end={HistoryUtility.formatDuration(entry.duration)}
                        isCurrent={entry.isCurrent}
                        label={`${entry.assignmentType} #${entry.vehicleNumber}`}
                    >
                        <UserLabel userId={entry.changedBy} size="small" className="mt-1" showIcon />
                    </TimelineItem>
                ))}
            </Timeline>
        </div>
    )
}
