import React from 'react'

import { Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'

/** The headline staffing estimates for the region and period in view. Plants regularly short always go by the 30
 *  days up to the period's end. */
export function DispatchStatisticsStaffingKPIStrip({ staffing, staffingWindow }) {
    const { extraDays, needed, plantDays, regularlyShort, shortDays, used } = staffing.summary
    const { hasHistory, historyLabel, recentLabel } = staffingWindow
    const count = (value) => (hasHistory && !staffing.failed ? fmtInt(value) : '\u2013')
    const ofDays = `of ${fmtInt(plantDays)} plant ${plantDays === 1 ? 'day' : 'days'}`
    return (
        <StatGroup>
            <Stat
                label="Plants Regularly Short"
                value={count(regularlyShort)}
                valueColor={regularlyShort ? 'var(--status-danger)' : undefined}
                hint={hasHistory ? `over the ${recentLabel}` : `staffing history starts ${historyLabel}`}
            />
            <Stat label="Days Short on Operators" value={count(shortDays)} hint={hasHistory && ofDays} />
            <Stat label="Days Overstaffed" value={count(extraDays)} hint={hasHistory && ofDays} />
            <Stat
                label="Operators Used"
                value={count(used)}
                hint={hasHistory && `${fmtInt(needed)} needed, all plant days added up`}
            />
        </StatGroup>
    )
}
