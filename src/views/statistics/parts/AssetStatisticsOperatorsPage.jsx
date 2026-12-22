import React from 'react'

import { Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtInt, fmtPct } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { AssetStatisticsEmpty } from './AssetStatisticsEmpty'
import { AssetWatchlistTable } from './AssetWatchlistTable'
import { ListPanel, NAME_COLUMN, PanelRow, PLANT_CODE_COLUMN, TablePanel } from './StatisticsPanels'

const BENCH_COLUMNS = [{ ...NAME_COLUMN, label: 'Operator' }, PLANT_CODE_COLUMN]

/** Operator coverage, for types with `hasOperatorAssignment`: Active assets with no operator next
 *  to operators with no asset, so they can be paired. */
export function AssetStatisticsOperatorsPage({ onSelectAsset, stats }) {
    const { operatorCoverage } = stats

    if (!operatorCoverage) {
        return (
            <AssetStatisticsEmpty
                icon="fa-circle-info"
                message="This asset type does not track operator assignments."
            />
        )
    }

    const {
        activeAssets,
        activeOperators,
        assignedAssets,
        benchedList,
        benchedOperators,
        unassignedAssetList,
        unassignedAssets
    } = operatorCoverage
    const coverageRate = activeAssets > 0 ? (assignedAssets / activeAssets) * 100 : 0

    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat
                    label="Coverage"
                    value={fmtPct(coverageRate)}
                    hint={`${fmtInt(assignedAssets)} of ${fmtInt(activeAssets)} active`}
                />
                <Stat label="Unassigned active" value={fmtInt(unassignedAssets)} hint="active asset, no operator" />
                <Stat label="Active operators" value={fmtInt(activeOperators)} hint="in scope" />
                <Stat label="On the bench" value={fmtInt(benchedOperators)} hint="active operator, no asset" />
            </StatGroup>

            <PanelRow>
                <ListPanel title="Active Assets Without an Operator" note={`Showing ${unassignedAssetList.length}`}>
                    <AssetWatchlistTable
                        headerLabel="Plant"
                        onSelect={onSelectAsset}
                        rows={unassignedAssetList}
                        valueAccessor={(row) => row.plant}
                        valueFormatter={(value) => value}
                    />
                </ListPanel>
                <TablePanel
                    columns={BENCH_COLUMNS}
                    empty="Every active operator has an assigned asset."
                    note={`Showing ${benchedList.length}`}
                    rows={benchedList}
                    title="Operators on the Bench"
                />
            </PanelRow>
        </div>
    )
}

export default AssetStatisticsOperatorsPage
