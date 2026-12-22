import React from 'react'

import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { CategoricalBarChart } from './CategoricalBarChart'
import { PanelRow } from './StatisticsPanels'
import { StatusPieChart } from './StatusPieChart'

export function PersonStatisticsStatusPage({ stats }) {
    const { statusDistribution, summary } = stats
    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat label="Active" value={fmtInt(summary.activeCount)} hint="on the roster today" />
                <Stat label="Inactive" value={fmtInt(summary.retiredCount)} hint="terminated / no-hire" />
                <Stat label="Trainers" value={fmtInt(summary.trainerCount)} hint="flagged as trainer" />
                <Stat
                    label="Missing data"
                    value={fmtInt(summary.missingPlant + summary.missingName + summary.missingPhone)}
                    hint="plant + name + phone gaps"
                />
            </StatGroup>
            <PanelRow>
                <Panel title="Roster Status Mix">
                    <StatusPieChart data={statusDistribution} />
                </Panel>
                <Panel title="By Status">
                    <CategoricalBarChart data={statusDistribution} />
                </Panel>
            </PanelRow>
        </div>
    )
}
