import React from 'react'

import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { NAME_COLUMN, PanelRow, PLANT_CODE_COLUMN, PLANT_COLUMN, TablePanel } from './StatisticsPanels'

const POSITION_COLUMN = { label: 'Position', value: (row) => row.position }
const RECENT_HIRE_COLUMNS = [
    NAME_COLUMN,
    PLANT_CODE_COLUMN,
    POSITION_COLUMN,
    { label: 'Status', value: (row) => row.status },
    { kind: 'total', label: 'Days on Roster', value: (row) => `${fmtInt(row.tenureDays)} d` }
]
const MISSING_TRAINER_COLUMNS = [
    PLANT_COLUMN,
    { kind: 'total', label: 'Active Roster', value: (row) => fmtInt(row.active) }
]
const NO_HIRE_COLUMNS = [NAME_COLUMN, PLANT_CODE_COLUMN, POSITION_COLUMN]

/** Tables under hiring: hires from the last 90 days, plants with no trainer, and no-hires. */
export function PersonStatisticsHiringRosterPanels({ noHireList, plantsMissingTrainers, recentHires }) {
    const missing = plantsMissingTrainers.length
    return (
        <>
            <TablePanel
                columns={RECENT_HIRE_COLUMNS}
                empty="No new hires within the last 90 days."
                note={`${recentHires.length} new`}
                rows={recentHires}
                title="Recent Hires (Last 90 Days)"
            />
            <PanelRow>
                <TablePanel
                    columns={MISSING_TRAINER_COLUMNS}
                    empty="Every plant with roster has a trainer."
                    note={missing > 0 ? `${missing} plant${missing === 1 ? '' : 's'}` : 'Coverage complete'}
                    rows={plantsMissingTrainers}
                    title="Plants Missing Trainer Coverage"
                />
                <TablePanel
                    columns={NO_HIRE_COLUMNS}
                    empty="No declined applicants on file."
                    note={`${noHireList.length} on file`}
                    rows={noHireList}
                    title="Declined / No-Hire"
                />
            </PanelRow>
        </>
    )
}
