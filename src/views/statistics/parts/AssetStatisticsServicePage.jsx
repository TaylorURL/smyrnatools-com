import React, { useMemo } from 'react'

import { Panel, Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtInt, fmtPct } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { formatCentralDate } from '../../../utils/plans/PlanUtility'
import { AssetWatchlistTable } from './AssetWatchlistTable'
import { CategoricalBarChart } from './CategoricalBarChart'
import { ChartNote, ListPanel } from './StatisticsPanels'

const SERVICE_BUCKETS = [
    { label: '0–30d', max: 30 },
    { label: '31–60d', max: 60 },
    { label: '61–90d', max: 90 },
    { label: '91–180d', max: 180 },
    { label: '181–365d', max: 365 },
    { label: '> 1 year', max: Infinity }
]

/** Groups assets by days since last service, in wider groups past 180 days. A "No record" group
 *  is added last when any asset has no valid date. */
const buildServiceBuckets = (items) => {
    const counts = SERVICE_BUCKETS.map(({ label }) => ({ count: 0, label }))
    let unknown = 0
    items.forEach((item) => {
        const ts = item.lastServiceDate
        if (!ts) {
            unknown += 1
            return
        }
        const days = Math.floor((Date.now() - new Date(ts).getTime()) / (1000 * 60 * 60 * 24))
        if (!Number.isFinite(days)) {
            unknown += 1
            return
        }
        const idx = SERVICE_BUCKETS.findIndex((bucket) => days <= bucket.max)
        const target = idx === -1 ? counts.length - 1 : idx
        counts[target].count += 1
    })
    if (unknown > 0) counts.push({ count: unknown, label: 'No Record' })
    return counts
}

const formatServiceDate = (iso) => {
    if (!iso) return 'Never recorded'
    const date = new Date(iso)
    if (!Number.isFinite(date.getTime())) return 'Invalid'
    return formatCentralDate(date)
}

/** Service Health: past-due count, days since service, and the most overdue first. An asset with
 *  no `lastServiceDate` shows only under "No service on record". */
export function AssetStatisticsServicePage({ onSelectAsset, stats }) {
    const { overdueServiceList, scopedItems, summary } = stats
    const operationalItems = useMemo(
        () => scopedItems.filter((item) => !['Retired', 'Terminated'].includes(item.status)),
        [scopedItems]
    )

    const serviceBuckets = useMemo(() => buildServiceBuckets(operationalItems), [operationalItems])
    const overdueRate = summary.total > 0 ? (summary.overdueService / summary.total) * 100 : 0

    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat
                    label="Past-due service"
                    value={fmtInt(summary.overdueService)}
                    hint={`${fmtPct(overdueRate)} of fleet`}
                />
                <Stat
                    label="No service on record"
                    value={fmtInt(operationalItems.filter((item) => !item.lastServiceDate).length)}
                    hint="lastServiceDate blank"
                />
                <Stat
                    label="Within last 30d"
                    value={fmtInt(serviceBuckets.find((b) => b.label === '0–30d')?.count || 0)}
                    hint="recently serviced"
                />
                <Stat
                    label="61-180d"
                    value={fmtInt(
                        (serviceBuckets.find((b) => b.label === '61–90d')?.count || 0) +
                            (serviceBuckets.find((b) => b.label === '91–180d')?.count || 0)
                    )}
                    hint="needs scheduling soon"
                />
                {summary.hasChip && (
                    <Stat label="Chips overdue" value={fmtInt(summary.overdueChip)} hint=">90d since last chip" />
                )}
            </StatGroup>

            <Panel title="Days Since Last Service">
                <CategoricalBarChart data={serviceBuckets} />
                <ChartNote>
                    Past-due threshold is <span className="font-semibold">180 days</span> for every asset type.
                </ChartNote>
            </Panel>

            <ListPanel title="Longest Overdue" note={`Showing ${overdueServiceList.length}`}>
                <AssetWatchlistTable
                    headerLabel="Last serviced"
                    onSelect={onSelectAsset}
                    rows={overdueServiceList}
                    valueAccessor={(row) => row.daysSinceService}
                    valueFormatter={(value, row) => {
                        const base =
                            value == null
                                ? formatServiceDate(row.lastServiceDate)
                                : `${formatServiceDate(row.lastServiceDate)} · ${fmtInt(value)}d ago`
                        return Number.isFinite(row.hours) && row.hours > 0
                            ? `${base} · ${fmtInt(Math.round(row.hours))}h`
                            : base
                    }}
                />
            </ListPanel>
        </div>
    )
}

export default AssetStatisticsServicePage
