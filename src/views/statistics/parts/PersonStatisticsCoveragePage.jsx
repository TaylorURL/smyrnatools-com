import React from 'react'

import Badge from '../../../components/badges/Badge'
import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import { TIER_META } from '../../../constants/roles/RoleTierConstants'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { AssetStatisticsEmpty } from './AssetStatisticsEmpty'
import {
    BarList,
    ChartNote,
    NAME_COLUMN,
    PanelRow,
    PLANT_CODE_COLUMN,
    PLANT_COLUMN,
    TablePanel
} from './StatisticsPanels'
import { TierTile } from './TierTile'

const plantCount = (count) => `${count} plant${count === 1 ? '' : 's'}`

const addedLabel = (days) => {
    if (days === 0) return 'today'
    return days === 1 ? 'yesterday' : `${fmtInt(days)} d ago`
}

const UNCOVERED_COLUMNS = [
    PLANT_COLUMN,
    {
        label: 'Status',
        value: () => (
            <Badge tone="danger" size="sm" uppercase={false} weight="semibold">
                No managers
            </Badge>
        )
    }
]
const SPOF_COLUMNS = [PLANT_COLUMN, { kind: 'total', label: 'Managers', value: (row) => row.count }]
const ADDITION_COLUMNS = [
    {
        ...NAME_COLUMN,
        value: (row) => (
            <>
                {row.name}
                {row.email && <div className="text-[12px] font-normal text-text-secondary">{row.email}</div>}
            </>
        )
    },
    PLANT_CODE_COLUMN,
    { label: 'Role', value: (row) => row.role },
    { kind: 'number', label: 'Added', value: (row) => addedLabel(row.daysSince) }
]

/** Coverage and risk for managers: uncovered plants, plants with one manager, roles and new adds. */
export function PersonStatisticsCoveragePage({ stats }) {
    const { managerCoverage, summary } = stats
    if (!managerCoverage) return <AssetStatisticsEmpty message="Coverage view is only available for managers." />

    const { domainBreakdown, loginHealth, recentAdditions, roleTiers, spofPlants, uncoveredPlants } = managerCoverage
    const totalTiered = roleTiers.admin + roleTiers.lead + roleTiers.manager + roleTiers.viewer
    const totalManagers = summary.total
    const hasDomains = domainBreakdown.length > 0
    const hiddenDomains = domainBreakdown.length - 8

    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat
                    label="Uncovered plants"
                    value={fmtInt(uncoveredPlants.length)}
                    hint={uncoveredPlants.length > 0 ? 'no managers assigned' : 'every plant covered'}
                />
                <Stat
                    label="Single-point-of-failure"
                    value={fmtInt(spofPlants.length)}
                    hint={spofPlants.length > 0 ? 'plants with only 1 manager' : 'all plants have backup'}
                />
                <Stat label="Recent additions" value={fmtInt(recentAdditions.length)} hint="added in last 30 d" />
                <Stat
                    label="Stale accounts"
                    value={fmtInt(loginHealth.stale + loginHealth.never)}
                    hint={`${fmtInt(loginHealth.stale)} > 90 d · ${fmtInt(loginHealth.never)} never`}
                />
            </StatGroup>

            <PanelRow>
                <Panel title="Role-Tier Balance">
                    <div className={`grid grid-cols-2 gap-4 ${hasDomains ? '' : 'lg:grid-cols-4'}`}>
                        {TIER_META.map((tier) => (
                            <TierTile
                                key={tier.id}
                                color={tier.color}
                                count={roleTiers[tier.id]}
                                hint={tier.hint}
                                label={tier.label}
                                total={totalTiered}
                            />
                        ))}
                    </div>
                    <ChartNote>
                        Tiers follow the same role weight that gates permissions, so the mix here matches who has what
                        access.
                    </ChartNote>
                </Panel>
                {hasDomains && (
                    <Panel title="Email Domain Mix">
                        <BarList
                            max={domainBreakdown[0].count}
                            rows={domainBreakdown.slice(0, 8).map((row) => ({
                                count: row.count,
                                name: row.label,
                                note: totalManagers > 0 ? `${Math.round((row.count / totalManagers) * 100)}%` : '—',
                                value: fmtInt(row.count)
                            }))}
                        />
                        {hiddenDomains > 0 && (
                            <ChartNote>{`+ ${hiddenDomains} more domain${hiddenDomains === 1 ? '' : 's'}`}</ChartNote>
                        )}
                    </Panel>
                )}
            </PanelRow>

            <PanelRow>
                <TablePanel
                    columns={UNCOVERED_COLUMNS}
                    empty="Every plant in scope has at least one manager."
                    note={uncoveredPlants.length > 0 ? plantCount(uncoveredPlants.length) : 'Coverage complete'}
                    rows={uncoveredPlants}
                    title="Plants With No Manager Coverage"
                />
                <TablePanel
                    columns={SPOF_COLUMNS}
                    empty="Every covered plant has at least two managers — no SPOF risk."
                    note={spofPlants.length > 0 ? plantCount(spofPlants.length) : 'All have backup'}
                    rows={spofPlants}
                    title="Single-Point-of-Failure Plants"
                />
            </PanelRow>

            <TablePanel
                columns={ADDITION_COLUMNS}
                empty="Nobody added in the last 30 days. Roster is stable."
                note={recentAdditions.length > 0 ? `${recentAdditions.length} new` : 'No new managers'}
                rows={recentAdditions}
                title="Recent Additions (Last 30 Days)"
            />
        </div>
    )
}
