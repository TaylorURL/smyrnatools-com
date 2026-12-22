import React from 'react'

import { fmtInt, fmtPct } from '../../../utils/plans/PlanStatisticsFormatUtility'

const HEAD = 'sticky top-0 z-10 whitespace-nowrap bg-bg-primary px-3 py-2 text-xs font-medium text-text-secondary'
const NUMBER = 'px-3 py-2 text-right font-mono tabular-nums'

/** Per-plant scorecard. Some columns show only if the config or `hasService` allows. Rates are
 *  worked out here from the raw counts in `rows` and `totalFleet`. It scrolls sideways in its own box
 *  until the card is wide enough to always hold every column; from there the headings stick to the
 *  page, which a scroll box would prevent. */
export function PlantScorecardTable({ config, hasService, rows, totalFleet }) {
    if (!rows.length) {
        return (
            <div className="px-4 py-4 text-center text-[13px] text-text-secondary">No plants with assets in scope.</div>
        )
    }
    const columns = [
        { label: 'Total', tone: 'font-semibold text-text-primary', value: (plant) => fmtInt(plant.total) },
        { label: 'Active', value: (plant) => fmtInt(plant.active) },
        { label: 'Spare', tone: 'text-text-secondary', value: (plant) => fmtInt(plant.spare) },
        { label: 'Shop', value: (plant) => fmtInt(plant.shop) },
        config?.hasVerification && {
            label: 'Verified',
            value: (plant) => fmtPct(plant.total > 0 ? (plant.verified / plant.total) * 100 : 0)
        },
        hasService && { label: 'Overdue', value: (plant) => fmtInt(plant.overdueService) },
        config?.hasOperatorAssignment && { label: 'No Op', value: (plant) => fmtInt(plant.unassignedActive) },
        { label: 'Issues', value: (plant) => fmtInt(plant.openIssues) },
        {
            label: 'Share',
            tone: 'text-text-secondary',
            value: (plant) => `${(totalFleet > 0 ? (plant.total / totalFleet) * 100 : 0).toFixed(1)}%`
        }
    ].filter(Boolean)
    return (
        <div className="[container-type:inline-size]">
            <div className="overflow-x-auto [@container(min-width:896px)]:overflow-visible">
                <table className="w-full border-separate border-spacing-0 text-[13px] [&_td]:border-t [&_td]:border-border-light">
                    <thead>
                        <tr>
                            <th scope="col" className={`${HEAD} left-0 z-20 text-left`}>
                                Plant
                            </th>
                            {columns.map(({ label }) => (
                                <th key={label} scope="col" className={`${HEAD} text-right`}>
                                    {label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((plant) => (
                            <tr key={plant.code}>
                                <td className="sticky left-0 min-w-[140px] [overflow-wrap:anywhere] bg-bg-primary px-3 py-2">
                                    <div className="flex items-baseline gap-2">
                                        <span className="h-2 w-2 shrink-0 rounded-full bg-accent [html.dark_&]:bg-accent-hover" />
                                        <span className="shrink-0 font-mono font-semibold tabular-nums text-text-primary">
                                            {plant.code}
                                        </span>
                                        {plant.name !== plant.code && (
                                            <span className="text-text-secondary">{plant.name}</span>
                                        )}
                                    </div>
                                </td>
                                {columns.map(({ label, tone = 'text-text-primary', value }) => (
                                    <td key={label} className={`${NUMBER} ${tone}`}>
                                        {value(plant)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
