import React from 'react'

import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { CategoricalBarChart } from './CategoricalBarChart'
import { NAME_COLUMN, PLANT_CODE_COLUMN, TablePanel } from './StatisticsPanels'

const STALE_COLUMNS = [
    NAME_COLUMN,
    PLANT_CODE_COLUMN,
    { label: 'Role', value: (row) => row.role },
    {
        kind: 'total',
        label: 'Last Login',
        value: (row) => (row.daysSince == null ? 'Never' : `${fmtInt(row.daysSince)} d`)
    }
]

/** Activity: how recently people logged in, with a chart and a list of unused accounts. */
export function PersonStatisticsActivityPage({ stats }) {
    const { lastLoginDistribution, staleManagers, summary } = stats
    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat
                    label="Avg recency"
                    value={summary.avgLastLoginDays != null ? `${fmtInt(summary.avgLastLoginDays)} d` : '—'}
                    hint="days since last login"
                />
                <Stat
                    label="Recent (≤ 7d)"
                    value={fmtInt(lastLoginDistribution.find((r) => r.label === '< 7 d')?.count || 0)}
                    hint="signed in this week"
                />
                <Stat
                    label="Stale (> 90d)"
                    value={fmtInt(
                        (lastLoginDistribution.find((r) => r.label === '91–180 d')?.count || 0) +
                            (lastLoginDistribution.find((r) => r.label === '> 180 d')?.count || 0)
                    )}
                    hint="long inactive"
                />
                <Stat label="Never" value={fmtInt(summary.neverLoggedIn)} hint="never logged in" />
            </StatGroup>
            <Panel title="Login Recency">
                <CategoricalBarChart data={lastLoginDistribution} />
            </Panel>
            <TablePanel
                columns={STALE_COLUMNS}
                empty="All managers are current."
                note={`Top ${staleManagers.length}`}
                rows={staleManagers}
                title="Stale Accounts"
            />
        </div>
    )
}
