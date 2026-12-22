/* eslint-disable react/forbid-dom-props */
import React from 'react'

import EmptyState from '../../../components/layout/EmptyState'
import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtFloat, fmtInt, fmtPct } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { AssetWatchlistTable } from './AssetWatchlistTable'
import { CategoricalBarChart } from './CategoricalBarChart'
import { ChartNote, ListPanel, PanelRow, PLANT_COLUMN, TablePanel } from './StatisticsPanels'

/** Shop sub-status hues, matching `STATUS_PALETTE` in the chart module so a
 *  sub-status keeps one colour between the tiles and the status donut. */
const SUB_STATUS_PALETTE = {
    'Down In Yard': 'var(--status-down-yard)',
    'In Shop': 'var(--status-shop)',
    'Ready For Pickup': 'var(--status-ready)',
    'Third Party Work': 'var(--status-third-party)',
    'Waiting For Shop': 'var(--status-waiting)'
}

/** One shop sub-status, drawn like `TierTile`: how many assets and their average days there (null
 *  if no dates). */
function SubStatusTile({ count, days, label, share }) {
    return (
        <div className="flex flex-col gap-1 rounded-card border border-border-light bg-bg-primary p-2 md:p-3">
            <div className="flex items-baseline gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: SUB_STATUS_PALETTE[label] }} />
                <span className="text-[12px] font-medium text-text-secondary">{label}</span>
            </div>
            <div className="flex items-baseline gap-2">
                <span className="font-heading text-[20px] font-semibold tabular-nums text-text-primary">
                    {fmtInt(count)}
                </span>
                {share > 0 && (
                    <span className="text-[12px] tabular-nums text-text-secondary">{fmtPct(share * 100)}</span>
                )}
            </div>
            <div className="text-[12px] text-text-secondary">
                {days != null ? `${fmtFloat(days)}d avg in this bucket` : 'tenure not recorded'}
            </div>
        </div>
    )
}

const dash = (count) => (count > 0 ? fmtInt(count) : '—')
const SUB_STATUS_COLUMNS = [
    { kind: 'number', label: 'In Shop', title: 'In active repair', value: (row) => dash(row.inShop) },
    { kind: 'number', label: '3rd Party', title: 'Outsourced repair work', value: (row) => dash(row.thirdParty) },
    { kind: 'number', label: 'Ready', title: 'Done, awaiting pickup', value: (row) => dash(row.readyForPickup) },
    { kind: 'number', label: 'Waiting', title: 'Waiting to enter the shop', value: (row) => dash(row.waitingForShop) },
    { kind: 'number', label: 'Down', title: 'Down in the yard, urgent', value: (row) => dash(row.downInYard) }
]
const SHOP_LOAD_COLUMNS = [PLANT_COLUMN, { kind: 'total', label: 'Total', value: (row) => fmtInt(row.total) }]

/** Shop Performance: assets in the shop right now, and days since they went In Shop. Types with
 *  `hasShopSubStatuses` (mixers) are also split by sub-status. */
export function AssetStatisticsShopPerformancePage({ onSelectAsset, stats }) {
    const { shopPerformance, summary } = stats
    const {
        avgShopDays,
        downInYardCount,
        inShopCount,
        readyForPickupCount,
        readyForPickupQueue,
        shopByPlant,
        shopRate,
        stuckCount,
        stuckInShop,
        stuckThreshold,
        subStatusDistribution,
        supportsSubStatuses,
        tenureDistribution,
        thirdPartyCount,
        totalInShop,
        waitingForShopCount
    } = shopPerformance

    if (totalInShop === 0) {
        return (
            <div className="flex flex-col gap-4">
                <StatGroup>
                    <Stat label="In shop" value="0" hint="shop is empty" />
                    <Stat label="Shop rate" value="0%" hint="of operational fleet" />
                    <Stat label="Avg days in shop" value="—" hint="no shop entries" />
                    <Stat label={`Stuck > ${stuckThreshold}d`} value="0" hint="nothing flagged" />
                </StatGroup>
                <Panel>
                    <EmptyState icon="fa-circle-check" title="Nothing in the shop right now">
                        Every operational asset in scope is on the road or on standby.
                    </EmptyState>
                </Panel>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat label="In shop" value={fmtInt(totalInShop)} hint={`${fmtPct(shopRate * 100)} of fleet`} />
                <Stat
                    label="Avg days in shop"
                    value={avgShopDays != null ? `${fmtFloat(avgShopDays)}d` : '—'}
                    hint={supportsSubStatuses ? 'across every sub-status' : 'time in shop status'}
                />
                <Stat label={`Stuck > ${stuckThreshold}d`} value={fmtInt(stuckCount)} hint="needs attention" />
                {supportsSubStatuses ? (
                    <Stat label="Ready for pickup" value={fmtInt(readyForPickupCount)} hint="done, awaiting pickup" />
                ) : (
                    <Stat label="Plants impacted" value={fmtInt(shopByPlant.length)} hint="plants with shop entries" />
                )}
            </StatGroup>

            {supportsSubStatuses && (
                <Panel title="Where the queue stands">
                    <div className="grid grid-cols-2 gap-2 max-md:[&>:last-child]:col-span-2 md:gap-4 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
                        {[
                            ['In Shop', inShopCount],
                            ['Third Party Work', thirdPartyCount],
                            ['Ready For Pickup', readyForPickupCount],
                            ['Waiting For Shop', waitingForShopCount],
                            ['Down In Yard', downInYardCount]
                        ].map(([label, count]) => (
                            <SubStatusTile
                                key={label}
                                count={count}
                                days={subStatusDistribution.find((row) => row.label === label)?.avgDays}
                                label={label}
                                share={count / totalInShop}
                            />
                        ))}
                    </div>
                </Panel>
            )}

            <PanelRow>
                <Panel title="Days Currently in Shop">
                    <CategoricalBarChart data={tenureDistribution} />
                    <ChartNote>
                        Histogram of how long each asset has been in its current shop sub-status. Tail past 30 days is
                        where shop intervention pays off the most.
                    </ChartNote>
                </Panel>
                <TablePanel
                    columns={supportsSubStatuses ? [...SHOP_LOAD_COLUMNS, ...SUB_STATUS_COLUMNS] : SHOP_LOAD_COLUMNS}
                    empty="No plants currently have shop entries."
                    rows={shopByPlant}
                    title="Shop Load by Plant"
                />
            </PanelRow>

            <ListPanel title="Stuck in Shop" note={`Top ${stuckInShop.length} by days in shop`}>
                <AssetWatchlistTable
                    headerLabel="Days in shop"
                    onSelect={onSelectAsset}
                    rows={stuckInShop}
                    valueAccessor={(row) => row.days}
                    valueFormatter={(value) => (value == null ? '—' : `${fmtInt(value)}d`)}
                />
            </ListPanel>

            {supportsSubStatuses && readyForPickupQueue.length > 0 && (
                <ListPanel
                    title="Ready-for-Pickup Queue"
                    note={`${readyForPickupQueue.length} asset${readyForPickupQueue.length === 1 ? '' : 's'} waiting`}
                >
                    <AssetWatchlistTable
                        headerLabel="Waiting"
                        onSelect={onSelectAsset}
                        rows={readyForPickupQueue}
                        valueAccessor={(row) => row.days}
                        valueFormatter={(value) => (value == null ? '—' : `${fmtInt(value)}d`)}
                    />
                </ListPanel>
            )}

            {summary.total > 0 && totalInShop / summary.total < 0.05 && (
                <div className="flex items-center justify-center gap-2 py-2 text-[13px] text-text-secondary">
                    <i className="fas fa-circle-check text-[14px]" />
                    Shop is running lean — under 5% of the fleet is in repair.
                </div>
            )}
        </div>
    )
}

export default AssetStatisticsShopPerformancePage
