import React from 'react'
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

import { PLAN_STATS_CHART_TOOLTIP_STYLE } from '../../../constants/plans/PlanStatisticsConstants'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'

/** Chart colours by `displayStatus`, which includes shop sub-statuses. Others use `fallbackColors`. */
const STATUS_PALETTE = {
    Active: 'var(--status-active)',
    'At Shop': 'var(--status-shop)',
    'Down In Yard': 'var(--status-down-yard)',
    'In Shop': 'var(--status-shop)',
    'Ready For Pickup': 'var(--status-ready)',
    Retired: 'var(--text-tertiary)',
    Spare: 'var(--status-spare)',
    'Third Party Work': 'var(--status-third-party)',
    'Waiting For Shop': 'var(--status-waiting)'
}

const fallbackColors = [
    'var(--series-1)',
    'var(--series-2)',
    'var(--series-3)',
    'var(--series-4)',
    'var(--series-5)',
    'var(--series-6)',
    'var(--series-7)'
]

const colorFor = (label, index) => STATUS_PALETTE[label] || fallbackColors[index % fallbackColors.length]

/** Donut of the fleet's status mix. Retired assets never reach it — the
 *  distribution is aggregated over operational items only. As tall as `CategoricalBarChart`, which
 *  sits beside it. */
export function StatusPieChart({ data }) {
    if (!data?.length) {
        return (
            <div className="flex items-center justify-center py-8 text-[13px] text-text-secondary">
                No status data in scope.
            </div>
        )
    }
    return (
        <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Tooltip
                        contentStyle={PLAN_STATS_CHART_TOOLTIP_STYLE}
                        formatter={(value) => [fmtInt(value), 'Assets']}
                        itemStyle={{ color: 'var(--text-primary)' }}
                    />
                    <Legend
                        align="right"
                        formatter={(label) => <span className="text-text-secondary">{label}</span>}
                        iconSize={10}
                        layout="vertical"
                        verticalAlign="middle"
                        wrapperStyle={{ fontSize: 12, lineHeight: '20px' }}
                    />
                    <Pie
                        data={data}
                        dataKey="count"
                        nameKey="label"
                        innerRadius={45}
                        outerRadius={80}
                        paddingAngle={1}
                        stroke="var(--bg-primary)"
                    >
                        {data.map((entry, index) => (
                            <Cell key={entry.label} fill={colorFor(entry.label, index)} />
                        ))}
                    </Pie>
                </PieChart>
            </ResponsiveContainer>
        </div>
    )
}
