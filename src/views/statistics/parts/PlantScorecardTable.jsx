/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { fmtInt, fmtPct } from '../../../utils/plans/PlanStatisticsFormatUtility'

/** Per-plant scorecard. Some columns show only if the config or `hasService` allows. Rates are
 *  worked out here from the raw counts in `rows` and `totalFleet`. */
export function PlantScorecardTable({ accent, config, hasService, rows, totalFleet }) {
    if (!rows.length) {
        return <div className="text-[12px] py-4 text-center text-text-tertiary">No plants with assets in scope.</div>
    }
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-[12px] border-collapse">
                <thead>
                    <tr className="text-text-tertiary">
                        <th scope="col" className="text-left font-medium text-[12px] px-3 py-2">
                            Plant
                        </th>
                        <th scope="col" className="text-right font-medium text-[12px] px-2 py-2">
                            Total
                        </th>
                        <th scope="col" className="text-right font-medium text-[12px] px-2 py-2">
                            Active
                        </th>
                        <th scope="col" className="text-right font-medium text-[12px] px-2 py-2">
                            Spare
                        </th>
                        <th scope="col" className="text-right font-medium text-[12px] px-2 py-2">
                            Shop
                        </th>
                        {config?.hasVerification && (
                            <th scope="col" className="text-right font-medium text-[12px] px-2 py-2">
                                Verified
                            </th>
                        )}
                        {hasService && (
                            <th scope="col" className="text-right font-medium text-[12px] px-2 py-2">
                                Overdue
                            </th>
                        )}
                        {config?.hasOperatorAssignment && (
                            <th scope="col" className="text-right font-medium text-[12px] px-2 py-2">
                                No Op
                            </th>
                        )}
                        <th scope="col" className="text-right font-medium text-[12px] px-2 py-2">
                            Issues
                        </th>
                        <th scope="col" className="text-right font-medium text-[12px] px-3 py-2">
                            Share
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((plant) => {
                        const share = totalFleet > 0 ? (plant.total / totalFleet) * 100 : 0
                        const verifiedRate = plant.total > 0 ? (plant.verified / plant.total) * 100 : 0
                        return (
                            <tr className="border-t border-border-light" key={plant.code}>
                                <td className="px-3 py-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <span
                                            className="inline-block w-2 h-2 rounded-full shrink-0"
                                            style={{ background: accent }}
                                        />
                                        <span className="font-mono tabular-nums font-semibold text-text-primary">
                                            {plant.code}
                                        </span>
                                        {plant.name !== plant.code && (
                                            <span className="truncate text-text-secondary">{plant.name}</span>
                                        )}
                                    </div>
                                </td>
                                <td className="px-2 py-2 text-right font-mono tabular-nums font-semibold text-text-primary">
                                    {fmtInt(plant.total)}
                                </td>
                                <td className="px-2 py-2 text-right font-mono tabular-nums text-text-primary">
                                    {fmtInt(plant.active)}
                                </td>
                                <td className="px-2 py-2 text-right font-mono tabular-nums text-text-secondary">
                                    {fmtInt(plant.spare)}
                                </td>
                                <td className="px-2 py-2 text-right font-mono tabular-nums text-text-primary">
                                    {fmtInt(plant.shop)}
                                </td>
                                {config?.hasVerification && (
                                    <td className="px-2 py-2 text-right font-mono tabular-nums text-text-primary">
                                        {fmtPct(verifiedRate)}
                                    </td>
                                )}
                                {hasService && (
                                    <td className="px-2 py-2 text-right font-mono tabular-nums text-text-primary">
                                        {fmtInt(plant.overdueService)}
                                    </td>
                                )}
                                {config?.hasOperatorAssignment && (
                                    <td className="px-2 py-2 text-right font-mono tabular-nums text-text-primary">
                                        {fmtInt(plant.unassignedActive)}
                                    </td>
                                )}
                                <td className="px-2 py-2 text-right font-mono tabular-nums text-text-primary">
                                    {fmtInt(plant.openIssues)}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums text-text-secondary">
                                    {share.toFixed(1)}%
                                </td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}
