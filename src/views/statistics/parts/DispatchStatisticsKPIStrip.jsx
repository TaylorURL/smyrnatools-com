import React from 'react'

import { Stat, StatGroup } from '../../../components/layout/Panel'
import { FEW_VISITS, yardHours } from '../../../utils/dispatch/DispatchScoreUtility'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'

const NONE = '\u2013'

/** The region's yard score, and the plants at each end of it. A plant with only a few visits is not named best or
 *  furthest behind unless every plant has only a few. */
export function DispatchStatisticsKPIStrip({ failed, limit, standings, summary, yardWindow }) {
    const { over, overMinutes, score, visits } = summary
    const { hasHistory, historyLabel } = yardWindow
    const busy = standings.filter((row) => row.visits >= FEW_VISITS)
    const pool = busy.length ? busy : standings
    const best = pool[0]
    const last = pool.at(-1)
    const lost = overMinutes > 0 ? [...standings].sort((a, b) => b.overMinutes - a.overMinutes)[0] : null
    const under = (row) => row && `${row.score}% under ${limit} minutes`
    const hint = hasHistory
        ? `${fmtInt(visits - over)} of ${fmtInt(visits)} visits under ${limit} minutes`
        : `yard history starts ${historyLabel}`
    return (
        <StatGroup>
            <Stat
                label="Region Score"
                value={failed ? NONE : !hasHistory ? 'No History' : score === null ? 'No Visits' : `${score}%`}
                hint={failed ? undefined : hint}
            />
            <Stat
                label="Best Plant"
                value={best?.name ?? NONE}
                valueColor={best && 'var(--status-active)'}
                hint={under(best)}
            />
            <Stat
                label="Furthest Behind"
                value={last?.name ?? NONE}
                valueColor={last && 'var(--status-danger)'}
                hint={under(last)}
            />
            <Stat
                label="Most Time Lost"
                value={lost?.name ?? NONE}
                hint={lost && `${yardHours(lost.overMinutes)} of the region's ${yardHours(overMinutes)} past the limit`}
            />
        </StatGroup>
    )
}
