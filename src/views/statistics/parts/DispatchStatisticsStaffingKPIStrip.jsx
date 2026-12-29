import React from 'react'

import { Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'

/** The headline staffing estimates for the plants and period in view. Plants regularly short always go by the last
 *  30 days. */
export function DispatchStatisticsStaffingKPIStrip({ staffing }) {
    const { extraDays, needed, plantDays, regularlyShort, shortDays, used } = staffing.summary
    const ofDays = `of ${fmtInt(plantDays)} plant ${plantDays === 1 ? 'day' : 'days'}`
    return (
        <StatGroup>
            <Stat
                label="Plants Regularly Short"
                value={fmtInt(regularlyShort)}
                valueColor={regularlyShort ? 'var(--status-danger)' : undefined}
                hint="over the last 30 days"
            />
            <Stat label="Days Short on Operators" value={fmtInt(shortDays)} hint={ofDays} />
            <Stat label="Days Overstaffed" value={fmtInt(extraDays)} hint={ofDays} />
            <Stat
                label="Operators Used"
                value={fmtInt(used)}
                hint={`${fmtInt(needed)} needed, all plant days added up`}
            />
        </StatGroup>
    )
}
