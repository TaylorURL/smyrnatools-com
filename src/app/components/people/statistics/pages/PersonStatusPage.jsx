import React from 'react'

import { Panel, Stat, StatGroup } from '../../../../../components/layout/Panel'
import { DEFAULT_ACCENT_COLOR } from '../../../../../constants/themes/ThemeConstants'
import { fmtInt } from '../../../../../utils/plans/PlanStatisticsFormatUtility'
import { CategoricalBarChart, StatusPieChart } from '../../../../../views/statistics/parts/AssetStatisticsCharts'

export function PersonStatusPage({ accentColor, stats }) {
    const accent = accentColor || DEFAULT_ACCENT_COLOR
    const { statusDistribution, summary } = stats
    return (
        <div className="flex flex-col gap-4">
            <StatGroup columns={4}>
                <Stat label="Active" value={fmtInt(summary.activeCount)} hint="on the roster today" />
                <Stat label="Inactive" value={fmtInt(summary.retiredCount)} hint="terminated / no-hire" />
                <Stat label="Trainers" value={fmtInt(summary.trainerCount)} hint="flagged as trainer" />
                <Stat
                    label="Missing data"
                    value={fmtInt(summary.missingPlant + summary.missingName + summary.missingPhone)}
                    hint="plant + name + phone gaps"
                />
            </StatGroup>
            <Panel title="Roster Status Mix" innerClassName="p-3">
                {statusDistribution.length === 0 ? (
                    <div className="text-[12px] py-6 text-center text-text-tertiary">No status data in scope.</div>
                ) : (
                    <StatusPieChart data={statusDistribution} />
                )}
            </Panel>
            <Panel title="By Status" innerClassName="p-3">
                <CategoricalBarChart accent={accent} data={statusDistribution} height={220} />
            </Panel>
        </div>
    )
}
