import React from 'react'

import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtInt, fmtPct } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { CategoricalBarChart } from './CategoricalBarChart'

export function PersonStatisticsRolesPage({ kind, stats }) {
    const isOperators = kind === 'operators'
    const { roleDistribution, summary } = stats
    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat
                    label={isOperators ? 'Positions' : 'Roles'}
                    value={fmtInt(roleDistribution.length)}
                    hint={isOperators ? 'unique operator positions' : 'unique roles'}
                />
                <Stat
                    label="Top group"
                    value={roleDistribution[0] ? fmtInt(roleDistribution[0].count) : '—'}
                    hint={roleDistribution[0] ? roleDistribution[0].label : '—'}
                />
                <Stat
                    label="Top group share"
                    value={
                        roleDistribution[0] && summary.total > 0
                            ? fmtPct((roleDistribution[0].count / summary.total) * 100)
                            : '—'
                    }
                    hint="of roster"
                />
                {isOperators && (
                    <Stat label="Trainers" value={fmtInt(summary.trainerCount)} hint="across all positions" />
                )}
            </StatGroup>
            <Panel title={isOperators ? 'Position breakdown' : 'Role breakdown'}>
                {roleDistribution.length === 0 ? (
                    <div className="py-4 text-center text-[13px] text-text-secondary">Nothing assigned yet.</div>
                ) : (
                    <CategoricalBarChart data={roleDistribution} />
                )}
            </Panel>
        </div>
    )
}
