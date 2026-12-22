import React from 'react'

import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { CategoricalBarChart } from './CategoricalBarChart'
import { PLANT_COLUMN, TablePanel } from './StatisticsPanels'

/** People per plant. Operators add a Trainers column; managers show those with no plant. Shares
 *  count only active people. */
export function PersonStatisticsPlantsPage({ kind, stats }) {
    const isOperators = kind === 'operators'
    const { perPlant, summary } = stats
    const topPlants = perPlant.slice(0, 12).map((row) => ({ count: row.active, label: row.code }))
    const shareOf = (row) => (summary.activeCount > 0 ? (row.active / summary.activeCount) * 100 : 0)
    const columns = [
        PLANT_COLUMN,
        { kind: 'total', label: 'Total', value: (row) => fmtInt(row.total) },
        { kind: 'number', label: 'Active', value: (row) => fmtInt(row.active) },
        isOperators && { kind: 'quiet', label: 'Trainers', value: (row) => fmtInt(row.trainers) },
        { kind: 'quiet', label: 'Share', value: (row) => `${shareOf(row).toFixed(1)}%` }
    ].filter(Boolean)
    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat label="Plants in scope" value={fmtInt(perPlant.length)} hint="have at least one person" />
                <Stat
                    label="Most populated"
                    value={perPlant[0] ? fmtInt(perPlant[0].active) : '—'}
                    hint={perPlant[0] ? `${perPlant[0].code} · ${perPlant[0].name}` : '—'}
                />
                <Stat
                    label="Avg per plant"
                    value={perPlant.length > 0 ? fmtInt(Math.round(summary.activeCount / perPlant.length)) : '—'}
                    hint="active ÷ plants"
                />
                {isOperators ? (
                    <Stat
                        label="Trainers spread"
                        value={fmtInt(perPlant.filter((p) => p.trainers > 0).length)}
                        hint={`${fmtInt(summary.trainerCount)} trainers total`}
                    />
                ) : (
                    <Stat label="Missing plant" value={fmtInt(summary.missingPlant)} hint="managers without plant" />
                )}
            </StatGroup>
            <Panel title="Top Plants by Active Roster">
                <CategoricalBarChart data={topPlants} />
            </Panel>
            <TablePanel
                columns={columns}
                fitsFrom={320}
                empty="No plants in scope."
                note={`Showing ${perPlant.length} plants`}
                rows={perPlant}
                title="Per-Plant Scorecard"
            />
        </div>
    )
}
