import React, { useMemo } from 'react'

import { Stat, StatGroup } from '../../../components/layout/Panel'
import { itemDisplayId } from '../../../hooks/statistics/useAssetStatistics'
import { fmtInt, fmtPct } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { AssetWatchlistTable } from './AssetWatchlistTable'
import { ListPanel } from './StatisticsPanels'

const displayStatus = (item) => {
    const status = String(item.status || 'Unknown')
    if (status !== 'In Shop') return status
    const map = {
        down_in_yard: 'Down In Yard',
        in_shop: 'At Shop',
        ready_for_pickup: 'Ready For Pickup',
        third_party: 'Third Party Work',
        waiting_for_shop: 'Waiting For Shop'
    }
    return map[item.shopStatus] || 'In Shop'
}

/** Days since the last check (`updatedLast`), or else the last edit. Null shows as "Never". */
const daysSinceVerifiedSignal = (item) => {
    const ts = item.updatedLast || item.updatedAt
    if (!ts) return null
    const time = new Date(ts).getTime()
    if (!Number.isFinite(time)) return null
    return Math.max(0, Math.floor((Date.now() - time) / (1000 * 60 * 60 * 24)))
}

/** Verification and missing data. Checks reset every Monday at 5 PM Central, so many unverified
 *  assets early in the week is normal. Retired and terminated assets are left out. */
export function AssetStatisticsVerificationPage({ config, onSelectAsset, stats }) {
    const { operatorNames, scopedItems, summary } = stats

    // Unverified assets, longest untouched first; those with no date at all come first.
    const unverifiedAssets = useMemo(() => {
        const enriched = scopedItems
            .filter((item) => !['Retired', 'Terminated'].includes(item.status))
            .filter((item) => !(typeof item.isVerified === 'function' && item.isVerified()))
            .map((item) => ({
                days: daysSinceVerifiedSignal(item),
                id: item.id,
                identifier: itemDisplayId(item, config),
                operatorName: operatorNames.get(item.assignedOperator) || null,
                plant: item.assignedPlant || '—',
                status: displayStatus(item)
            }))
        enriched.sort((a, b) => (b.days ?? Infinity) - (a.days ?? Infinity))
        return enriched.slice(0, 20)
    }, [config, operatorNames, scopedItems])

    // Assets missing VIN, make, model or year, worst first. The VIN is `vinNumber` or `vin`.
    const missingDataAssets = useMemo(() => {
        const enriched = scopedItems
            .filter((item) => !['Retired', 'Terminated'].includes(item.status))
            .map((item) => {
                const missing = []
                const vin = item.vinNumber || item.vin
                if (!vin) missing.push('VIN')
                if (!item.make) missing.push('Make')
                if (!item.model) missing.push('Model')
                if (!item.year) missing.push('Year')
                return {
                    id: item.id,
                    identifier: itemDisplayId(item, config),
                    missing,
                    operatorName: operatorNames.get(item.assignedOperator) || null,
                    plant: item.assignedPlant || '—',
                    status: displayStatus(item)
                }
            })
            .filter((row) => row.missing.length > 0)
        enriched.sort((a, b) => b.missing.length - a.missing.length)
        return enriched.slice(0, 20)
    }, [config, operatorNames, scopedItems])

    const verifiedRatePct = summary.total > 0 ? (summary.verifiedRate || 0) * 100 : 0
    const completeRatePct =
        summary.total > 0 ? ((summary.total - summary.assetsMissingAnyField) / summary.total) * 100 : 0

    return (
        <div className="flex flex-col gap-4">
            <StatGroup>
                <Stat
                    label="Verified"
                    value={fmtPct(verifiedRatePct)}
                    hint={`${fmtInt(summary.verified)} of ${fmtInt(summary.total)}`}
                />
                <Stat label="Unverified" value={fmtInt(summary.unverified)} hint="not checked this week" />
                <Stat
                    label="Data complete"
                    value={fmtPct(completeRatePct)}
                    hint={`${fmtInt(summary.assetsMissingAnyField)} assets missing fields`}
                />
                <Stat
                    label="Fields blank"
                    value={fmtInt(
                        summary.missingVin + summary.missingMake + summary.missingModel + summary.missingYear
                    )}
                    hint="VIN + Make + Model + Year"
                />
            </StatGroup>

            <StatGroup>
                <Stat label="Missing VIN" value={fmtInt(summary.missingVin)} hint="asset records without a VIN" />
                <Stat label="Missing Make" value={fmtInt(summary.missingMake)} hint="manufacturer blank" />
                <Stat label="Missing Model" value={fmtInt(summary.missingModel)} hint="model name blank" />
                <Stat label="Missing Year" value={fmtInt(summary.missingYear)} hint="model year blank" />
            </StatGroup>

            <ListPanel title="Unverified Assets" note={`Showing ${unverifiedAssets.length}`}>
                <AssetWatchlistTable
                    headerLabel="Days since edit"
                    onSelect={onSelectAsset}
                    rows={unverifiedAssets}
                    valueAccessor={(row) => row.days}
                    valueFormatter={(value) => (value == null ? 'Never' : `${fmtInt(value)}d`)}
                />
            </ListPanel>

            <ListPanel title="Assets Missing Identification Fields" note={`Showing ${missingDataAssets.length}`}>
                <AssetWatchlistTable
                    headerLabel="Fields missing"
                    onSelect={onSelectAsset}
                    rows={missingDataAssets}
                    valueAccessor={(row) => row.missing.length}
                    valueFormatter={(_value, row) => row.missing.join(', ')}
                />
            </ListPanel>
        </div>
    )
}

export default AssetStatisticsVerificationPage
