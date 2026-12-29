import React from 'react'

import { Stat, StatGroup } from '../../../components/layout/Panel'
import { yardMinutes, yardScoreTone } from '../../../utils/dispatch/DispatchScoreUtility'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'

/** The headline yard figures for the plants and period in view. */
export function DispatchStatisticsKPIStrip({ limit, summary }) {
    const { over, overMinutes, plants, score, visits } = summary
    return (
        <StatGroup>
            <Stat
                label={`Yard Stays Under ${limit} Minutes`}
                value={score === null ? 'No Stays' : `${score}%`}
                valueColor={yardScoreTone(score)}
                hint={`${fmtInt(visits - over)} of ${fmtInt(visits)} stays`}
            />
            <Stat
                label="Yard Stays"
                value={fmtInt(visits)}
                hint={`across ${fmtInt(plants)} ${plants === 1 ? 'plant' : 'plants'}`}
            />
            <Stat
                label={`Over ${limit} Minutes`}
                value={fmtInt(over)}
                valueColor={over ? 'var(--status-danger)' : undefined}
                hint="stays past the limit"
            />
            <Stat
                label={`Total Time Over ${limit} Minutes`}
                value={yardMinutes(overMinutes, true)}
                hint="all stays added up"
            />
        </StatGroup>
    )
}
