import React from 'react'

import { Stat, StatGroup } from '../../../components/layout/Panel'
import { fmtFloat, fmtInt, fmtPct } from '../../../utils/plans/PlanStatisticsFormatUtility'

/** Up to five headline tiles from `summary`. Tiles show only if the asset type tracks that thing;
 *  shop count and time in status fill any free slots. */
export function AssetStatisticsKPIStrip({ config, summary }) {
    const verifiedValue = summary.total > 0 ? fmtPct((summary.verifiedRate || 0) * 100) : '—'
    const overdueLabel = summary.hasService ? `${fmtInt(summary.overdueService)} past due` : 'service tracking off'
    const issuesLabel = summary.openIssues > 0 ? `${fmtInt(summary.assetsWithOpenIssues)} assets` : 'no open issues'
    const ageHint = summary.avgFleetYear != null ? `model year ${summary.avgFleetYear}` : 'no year data'

    const verificationTile = config?.hasVerification
        ? { hint: 'fleet-wide check', label: 'Verified', value: verifiedValue }
        : null
    const serviceTile = summary.hasService
        ? { hint: overdueLabel, label: 'Service Overdue', value: fmtInt(summary.overdueService) }
        : null
    const issuesTile = { hint: issuesLabel, label: 'Open Issues', value: fmtInt(summary.openIssues) }
    const shopTile = {
        hint: `${fmtInt(summary.shopCount)} in shop`,
        label: 'In Shop',
        value: fmtInt(summary.shopCount)
    }
    const cleanlinessTile = summary.hasCleanliness
        ? {
              hint: summary.dirtyCount > 0 ? `${fmtInt(summary.dirtyCount)} below 3 Stars` : 'no dirty assets',
              label: 'Avg Cleanliness',
              value: summary.cleanlinessAvg != null ? `${fmtFloat(summary.cleanlinessAvg)} Stars` : '—'
          }
        : null
    const operatorTile = config?.hasOperatorAssignment
        ? {
              hint:
                  summary.unassignedActive > 0
                      ? `${fmtInt(summary.unassignedActive)} active w/o operator`
                      : 'fully covered',
              label: 'Unassigned',
              value: fmtInt(summary.unassignedActive)
          }
        : null
    const tenureTile = {
        hint: ageHint,
        label: 'Avg Status Tenure',
        value: summary.avgStatusTenure != null ? `${fmtInt(summary.avgStatusTenure)}d` : '—'
    }

    // Tiles show in this order. The last ones are added only if there is room.
    const tiles = [
        { hint: `${fmtInt(summary.activeCount)} active`, label: 'Total Fleet', value: fmtInt(summary.total) }
    ]
    if (verificationTile) tiles.push(verificationTile)
    if (serviceTile) tiles.push(serviceTile)
    tiles.push(issuesTile)
    if (cleanlinessTile) tiles.push(cleanlinessTile)
    if (operatorTile && tiles.length < 5) tiles.push(operatorTile)
    if (tiles.length < 5) tiles.push(shopTile)
    if (tiles.length < 5) tiles.push(tenureTile)

    return (
        <StatGroup columns={5}>
            {tiles.slice(0, 5).map((tile) => (
                <Stat key={tile.label} hint={tile.hint} label={tile.label} value={tile.value} />
            ))}
        </StatGroup>
    )
}

export default AssetStatisticsKPIStrip
