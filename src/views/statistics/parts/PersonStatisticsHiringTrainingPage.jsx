import React from 'react'

import { Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtInt, fmtScorePct } from '../../../utils/plans/PlanStatisticsFormatUtility'
import {
    daysUntilLabel,
    formatEventDate,
    formatPendingDate
} from '../../../utils/statistics/PersonStatisticsFormatUtility'
import { AssetStatisticsEmpty } from './AssetStatisticsEmpty'
import { PersonStatisticsHiringRosterPanels } from './PersonStatisticsHiringRosterPanels'
import { NAME_COLUMN, PLANT_CODE_COLUMN, POSITION_COLUMN, TablePanel } from './StatisticsPanels'

const PENDING_COLUMNS = [
    NAME_COLUMN,
    PLANT_CODE_COLUMN,
    POSITION_COLUMN,
    {
        label: 'Start Date',
        value: (row) => <span className="block min-w-12">{formatPendingDate(row.pendingStartDate)}</span>
    },
    { kind: 'total', label: 'Countdown', value: (row) => daysUntilLabel(row.daysUntilStart) }
]
const TRAINING_COLUMNS = [
    NAME_COLUMN,
    PLANT_CODE_COLUMN,
    {
        label: 'Trainer',
        value: (row) => (
            <span className="block min-w-20 [overflow-wrap:anywhere]">
                {row.assignedTrainerName || <span className="italic">No trainer</span>}
            </span>
        )
    },
    {
        kind: 'total',
        label: 'Days In',
        value: (row) => (row.daysInTraining == null ? '—' : `${fmtInt(row.daysInTraining)} d`)
    }
]
const TRAINER_COLUMNS = [
    { ...NAME_COLUMN, label: 'Trainer' },
    PLANT_CODE_COLUMN,
    POSITION_COLUMN,
    { kind: 'total', label: 'Mentees', value: (row) => fmtInt(row.mentees) }
]
/** In a phone's card, room for a date on two lines; the 12px text pays for it with a five-digit plant. */
const HIRED_COLUMNS = [
    NAME_COLUMN,
    PLANT_CODE_COLUMN,
    POSITION_COLUMN,
    {
        label: 'Status',
        value: (row) => (
            <span className="[@container(min-width:356px)_and_(max-width:399.98px)]:text-[12px]">{row.status}</span>
        )
    },
    {
        kind: 'number',
        label: 'Hired',
        value: (row) => (
            <span className="block [@container(min-width:356px)_and_(max-width:399.98px)]:min-w-[51px] [@container(min-width:356px)_and_(max-width:399.98px)]:text-[12px]">
                {formatEventDate(row.eventDate)}
            </span>
        )
    }
]
const TERMINATED_COLUMNS = [
    NAME_COLUMN,
    PLANT_CODE_COLUMN,
    POSITION_COLUMN,
    { kind: 'total', label: 'Effective', value: (row) => formatEventDate(row.eventDate) }
]

/** Hiring and training for operators: Pending Start, Training, trainers, recent hires, No Hire,
 *  and plants with no trainer. */
export function PersonStatisticsHiringTrainingPage({ stats }) {
    const { hiringTraining, summary } = stats
    if (!hiringTraining) {
        return <AssetStatisticsEmpty message="Hiring & training data only applies to operators." />
    }

    const {
        counts,
        hiredRetained,
        hiresInPeriod,
        inTraining,
        noHireList,
        pendingStarts,
        periodActive,
        plantsMissingTrainers,
        recentHires,
        retentionRate,
        terminatedInPeriod,
        trainers
    } = hiringTraining
    const startingSoon = pendingStarts.filter((row) => row.daysUntilStart != null && row.daysUntilStart <= 7).length
    const overdueStarts = pendingStarts.filter((row) => row.daysUntilStart != null && row.daysUntilStart < 0).length
    const periodHint = periodActive ? 'in selected period' : 'lifetime'

    return (
        <div className="flex flex-col gap-4">
            {/* Counts for the chosen dates, by createdAt (hires) or statusChangedAt (other
                changes). Retention uses those hires' current status. */}
            <StatGroup>
                <Stat label="Hired" value={fmtInt(counts.hired)} hint={periodHint} />
                <Stat label="Started training" value={fmtInt(counts.startedTraining)} hint={periodHint} />
                <Stat label="Activated" value={fmtInt(counts.activated)} hint={periodHint} />
                <Stat
                    label="Terminated"
                    value={fmtInt(counts.terminated)}
                    hint={counts.noHire > 0 ? `${periodHint} · ${fmtInt(counts.noHire)} declined` : periodHint}
                />
                <Stat
                    label="Retention"
                    value={fmtScorePct(retentionRate)}
                    hint={
                        counts.hired > 0
                            ? `${fmtInt(hiredRetained)} of ${fmtInt(counts.hired)} retained`
                            : `no hires ${periodHint}`
                    }
                />
            </StatGroup>

            {/* Live pipeline snapshot — independent of the selected period
                so dispatch always sees who's currently in the funnel. */}
            <StatGroup>
                <Stat
                    label="Pending starts"
                    value={fmtInt(pendingStarts.length)}
                    hint={
                        overdueStarts > 0
                            ? `${fmtInt(overdueStarts)} past start date`
                            : startingSoon > 0
                              ? `${fmtInt(startingSoon)} starting in 7 d`
                              : 'no active pipeline'
                    }
                />
                <Stat label="In training" value={fmtInt(inTraining.length)} hint="currently on-site with trainer" />
                <Stat
                    label="Trainers"
                    value={fmtInt(trainers.length)}
                    hint={`covering ${fmtInt(trainers.reduce((sum, t) => sum + t.mentees, 0))} mentees`}
                />
                <Stat label="Recent hires" value={fmtInt(recentHires.length)} hint="active, hired within 90 d" />
            </StatGroup>

            <TablePanel
                columns={PENDING_COLUMNS}
                empty="No pending starts in scope. Pipeline is clear."
                note={`${pendingStarts.length} in queue`}
                rows={pendingStarts}
                title="Pending Starts"
            />

            <TablePanel
                columns={TRAINING_COLUMNS}
                empty="Nobody is in training right now."
                note={`${inTraining.length} active`}
                rows={inTraining}
                title="Currently in Training"
            />
            <TablePanel
                columns={TRAINER_COLUMNS}
                empty="No trainers flagged on the roster."
                note={`${trainers.length} trainers`}
                rows={trainers}
                title="Trainer Roster"
            />

            {periodActive && (
                <>
                    <TablePanel
                        columns={HIRED_COLUMNS}
                        empty="No hires inside the selected window."
                        note={`${hiresInPeriod.length} new`}
                        rows={hiresInPeriod}
                        title="Hires in Period"
                    />
                    <TablePanel
                        columns={TERMINATED_COLUMNS}
                        empty="No terminations inside the selected window."
                        note={`${terminatedInPeriod.length} ended`}
                        rows={terminatedInPeriod}
                        title="Terminations in Period"
                    />
                </>
            )}

            <PersonStatisticsHiringRosterPanels
                noHireList={noHireList}
                plantsMissingTrainers={plantsMissingTrainers}
                recentHires={recentHires}
            />

            {summary.total > 0 && pendingStarts.length === 0 && inTraining.length === 0 && (
                <div className="flex items-center justify-center gap-2 py-2 text-[13px] text-text-secondary">
                    <i className="fas fa-circle-check text-[14px]" />
                    Hiring pipeline is empty — every operator is either training or already in production.
                </div>
            )}
        </div>
    )
}
